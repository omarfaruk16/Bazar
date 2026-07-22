import { Router } from "express";
import { query, pool } from "../lib/db.js";
import { requireUser } from "../middleware/user.js";
import { asyncHandler, HttpError } from "../lib/util.js";
import { generateReferralCode } from "../lib/referral.js";

const r = Router();

// ---------------------------------------------------------------------------
// PUBLIC — referral program summary (for the "Refer & earn" screen)
// ---------------------------------------------------------------------------
r.get(
  "/program",
  asyncHandler(async (_req, res) => {
    const { rows } = await query(
      `SELECT is_active, commission_percent, min_order_amount, max_commission_per_order,
              hold_days, commission_scope, eligible_days, min_withdrawal, terms
       FROM referral_settings WHERE id = true`
    );
    res.json(rows[0] || null);
  })
);

// ---------------------------------------------------------------------------
// PUBLIC — register a profile (DEV STUB for signup).
// body: { full_name, email, phone, referral_code? (of the referrer) }
// Returns the new profile incl. its own referral_code.
// ---------------------------------------------------------------------------
r.post(
  "/register",
  asyncHandler(async (req, res) => {
    const { full_name, email, phone, referral_code, id } = req.body || {};

    let referredBy = null;
    if (referral_code) {
      const { rows } = await query(
        "SELECT id FROM profiles WHERE referral_code = $1 AND is_active = true",
        [String(referral_code).toUpperCase().trim()]
      );
      if (!rows.length) throw new HttpError(400, "Invalid referral code");
      referredBy = rows[0].id;
    }

    const code = await generateReferralCode();
    const { rows } = await query(
      `INSERT INTO profiles (id, full_name, email, phone, referral_code, referred_by)
       VALUES (COALESCE($1, gen_random_uuid()), $2, $3, $4, $5, $6)
       RETURNING *`,
      [id || null, full_name ?? null, email ?? null, phone ?? null, code, referredBy]
    );
    res.status(201).json(rows[0]);
  })
);

// ---------------------------------------------------------------------------
// Everything below needs a signed-in user.
// ---------------------------------------------------------------------------

// GET /me — profile + wallet + headline stats (releases matured commissions first)
r.get(
  "/me",
  requireUser,
  asyncHandler(async (req, res) => {
    await query("SELECT release_matured_commissions()");

    const { rows: pRows } = await query("SELECT * FROM profiles WHERE id = $1", [req.userId]);
    if (!pRows[0]) throw new HttpError(404, "Profile not found");

    await query("INSERT INTO wallets (user_id) VALUES ($1) ON CONFLICT DO NOTHING", [req.userId]);
    const { rows: wRows } = await query("SELECT * FROM wallets WHERE user_id = $1", [req.userId]);

    const { rows: statRows } = await query(
      `SELECT
         (SELECT COUNT(*)::int FROM profiles WHERE referred_by = $1) AS total_referrals,
         (SELECT COUNT(*)::int FROM profiles p
            WHERE p.referred_by = $1
              AND EXISTS (SELECT 1 FROM orders o WHERE o.user_id = p.id)) AS active_referrals`,
      [req.userId]
    );

    res.json({
      profile: pRows[0],
      wallet: wRows[0],
      stats: statRows[0],
    });
  })
);

// GET /me/referrals — the people this user referred + how much each earned them
r.get(
  "/me/referrals",
  requireUser,
  asyncHandler(async (req, res) => {
    const { rows } = await query(
      `SELECT p.id, p.full_name, p.phone, p.created_at,
              COALESCE(e.earned, 0) AS earned,
              COALESCE(o.orders, 0) AS orders
       FROM profiles p
       LEFT JOIN (
         SELECT referred_user_id, SUM(amount) AS earned
         FROM wallet_transactions
         WHERE user_id = $1 AND type = 'referral_commission' AND status <> 'cancelled'
         GROUP BY referred_user_id
       ) e ON e.referred_user_id = p.id
       LEFT JOIN (
         SELECT user_id, COUNT(*) AS orders FROM orders GROUP BY user_id
       ) o ON o.user_id = p.id
       WHERE p.referred_by = $1
       ORDER BY p.created_at DESC`,
      [req.userId]
    );
    res.json(rows);
  })
);

// GET /me/transactions — wallet ledger
r.get(
  "/me/transactions",
  requireUser,
  asyncHandler(async (req, res) => {
    const { rows } = await query(
      `SELECT t.*, p.full_name AS referred_name
       FROM wallet_transactions t
       LEFT JOIN profiles p ON p.id = t.referred_user_id
       WHERE t.user_id = $1
       ORDER BY t.created_at DESC
       LIMIT 100`,
      [req.userId]
    );
    res.json(rows);
  })
);

// GET /me/withdrawals — this user's withdrawal requests
r.get(
  "/me/withdrawals",
  requireUser,
  asyncHandler(async (req, res) => {
    const { rows } = await query(
      "SELECT * FROM withdrawals WHERE user_id = $1 ORDER BY created_at DESC",
      [req.userId]
    );
    res.json(rows);
  })
);

// POST /me/withdrawals — request a withdrawal from the AVAILABLE balance
// body: { amount, method, details }
r.post(
  "/me/withdrawals",
  requireUser,
  asyncHandler(async (req, res) => {
    const { amount, method, details } = req.body || {};
    const amt = Number(amount);
    if (!amt || amt <= 0) throw new HttpError(400, "Enter a valid amount");

    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      await client.query("SELECT release_matured_commissions()");

      const { rows: setRows } = await client.query(
        "SELECT min_withdrawal FROM referral_settings WHERE id = true"
      );
      const minW = Number(setRows[0]?.min_withdrawal || 0);
      if (amt < minW) throw new HttpError(400, `Minimum withdrawal is ৳${minW}`);

      const { rows: wRows } = await client.query(
        "SELECT available_balance FROM wallets WHERE user_id = $1 FOR UPDATE",
        [req.userId]
      );
      const available = Number(wRows[0]?.available_balance || 0);
      if (amt > available) throw new HttpError(400, "Amount exceeds your available balance");

      const { rows: wd } = await client.query(
        `INSERT INTO withdrawals (user_id, amount, method, details, status)
         VALUES ($1, $2, $3, $4, 'requested') RETURNING *`,
        [req.userId, amt, method ?? null, details ? JSON.stringify(details) : null]
      );

      // Reserve the funds out of available immediately.
      await client.query(
        "UPDATE wallets SET available_balance = available_balance - $1, updated_at = now() WHERE user_id = $2",
        [amt, req.userId]
      );
      await client.query(
        `INSERT INTO wallet_transactions (user_id, type, amount, status, note)
         VALUES ($1, 'withdrawal', $2, 'pending', $3)`,
        [req.userId, -amt, `Withdrawal request (${method || "n/a"})`]
      );

      await client.query("COMMIT");
      res.status(201).json(wd[0]);
    } catch (err) {
      await client.query("ROLLBACK");
      throw err;
    } finally {
      client.release();
    }
  })
);

export default r;
