import { Router } from "express";
import { query, pool } from "../lib/db.js";
import { requireAdmin } from "../middleware/auth.js";
import { asyncHandler, HttpError } from "../lib/util.js";

const r = Router();

// ---------------------------------------------------------------------------
// SETTINGS
// ---------------------------------------------------------------------------
r.get(
  "/settings",
  requireAdmin,
  asyncHandler(async (_req, res) => {
    const { rows } = await query("SELECT * FROM referral_settings WHERE id = true");
    res.json(rows[0] || null);
  })
);

r.put(
  "/settings",
  requireAdmin,
  asyncHandler(async (req, res) => {
    const b = req.body || {};
    const allowed = [
      "is_active", "commission_percent", "min_order_amount", "max_commission_per_order",
      "hold_days", "commission_scope", "eligible_days", "min_withdrawal", "terms",
    ];
    const sets = [];
    const params = [];
    for (const key of allowed) {
      if (key in b) {
        params.push(b[key] === "" ? null : b[key]);
        sets.push(`${key} = $${params.length}`);
      }
    }
    if (!sets.length) throw new HttpError(400, "No fields to update");
    const { rows } = await query(
      `UPDATE referral_settings SET ${sets.join(", ")} WHERE id = true RETURNING *`,
      params
    );
    res.json(rows[0]);
  })
);

// ---------------------------------------------------------------------------
// OVERVIEW — program-wide stats
// ---------------------------------------------------------------------------
r.get(
  "/overview",
  requireAdmin,
  asyncHandler(async (_req, res) => {
    await query("SELECT release_matured_commissions()");
    const { rows } = await query(
      `SELECT
         (SELECT COUNT(*)::int FROM profiles) AS total_users,
         (SELECT COUNT(*)::int FROM profiles WHERE referred_by IS NOT NULL) AS referred_users,
         (SELECT COALESCE(SUM(amount),0) FROM wallet_transactions
            WHERE type='referral_commission' AND status <> 'cancelled') AS total_commission,
         (SELECT COALESCE(SUM(pending_balance),0) FROM wallets) AS total_pending,
         (SELECT COALESCE(SUM(available_balance),0) FROM wallets) AS total_available,
         (SELECT COALESCE(SUM(total_withdrawn),0) FROM wallets) AS total_withdrawn,
         (SELECT COUNT(*)::int FROM withdrawals WHERE status = 'requested') AS pending_withdrawals`
    );
    res.json(rows[0]);
  })
);

// ---------------------------------------------------------------------------
// USERS — profiles with wallet balances + referral counts
// ---------------------------------------------------------------------------
r.get(
  "/users",
  requireAdmin,
  asyncHandler(async (req, res) => {
    const clauses = [];
    const params = [];
    if (req.query.q) {
      params.push(`%${req.query.q}%`);
      clauses.push(`(p.full_name ILIKE $${params.length} OR p.phone ILIKE $${params.length} OR p.email ILIKE $${params.length} OR p.referral_code ILIKE $${params.length})`);
    }
    const where = clauses.length ? `WHERE ${clauses.join(" AND ")}` : "";
    const { rows } = await query(
      `SELECT p.id, p.full_name, p.email, p.phone, p.referral_code, p.referred_by,
              p.created_at, ref.full_name AS referrer_name,
              COALESCE(w.available_balance,0) AS available_balance,
              COALESCE(w.pending_balance,0)   AS pending_balance,
              COALESCE(w.total_earned,0)      AS total_earned,
              COALESCE(w.total_withdrawn,0)   AS total_withdrawn,
              (SELECT COUNT(*)::int FROM profiles c WHERE c.referred_by = p.id) AS referral_count
       FROM profiles p
       LEFT JOIN wallets w  ON w.user_id = p.id
       LEFT JOIN profiles ref ON ref.id = p.referred_by
       ${where}
       ORDER BY p.created_at DESC
       LIMIT 200`,
      params
    );
    res.json(rows);
  })
);

// Manual wallet adjustment (credit or debit the AVAILABLE balance).
// body: { amount, note }  — positive to credit, negative to debit.
r.post(
  "/users/:id/adjust",
  requireAdmin,
  asyncHandler(async (req, res) => {
    const amount = Number(req.body?.amount);
    if (!amount) throw new HttpError(400, "amount is required");
    const note = req.body?.note || "Admin adjustment";

    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      await client.query("INSERT INTO wallets (user_id) VALUES ($1) ON CONFLICT DO NOTHING", [req.params.id]);
      await client.query(
        `INSERT INTO wallet_transactions (user_id, type, amount, status, note)
         VALUES ($1, 'adjustment', $2, 'available', $3)`,
        [req.params.id, amount, note]
      );
      await client.query(
        `UPDATE wallets
           SET available_balance = available_balance + $1,
               total_earned = total_earned + GREATEST($1, 0),
               updated_at = now()
         WHERE user_id = $2`,
        [amount, req.params.id]
      );
      await client.query("COMMIT");
      const { rows } = await query("SELECT * FROM wallets WHERE user_id = $1", [req.params.id]);
      res.json(rows[0]);
    } catch (err) {
      await client.query("ROLLBACK");
      throw err;
    } finally {
      client.release();
    }
  })
);

// ---------------------------------------------------------------------------
// WITHDRAWALS — list + process
// ---------------------------------------------------------------------------
r.get(
  "/withdrawals",
  requireAdmin,
  asyncHandler(async (req, res) => {
    const clauses = [];
    const params = [];
    if (req.query.status) {
      params.push(req.query.status);
      clauses.push(`w.status = $${params.length}`);
    }
    const where = clauses.length ? `WHERE ${clauses.join(" AND ")}` : "";
    const { rows } = await query(
      `SELECT w.*, p.full_name, p.phone, p.referral_code
       FROM withdrawals w JOIN profiles p ON p.id = w.user_id
       ${where}
       ORDER BY w.created_at DESC LIMIT 200`,
      params
    );
    res.json(rows);
  })
);

// PUT /withdrawals/:id — { status: approved|paid|rejected, admin_note? }
r.put(
  "/withdrawals/:id",
  requireAdmin,
  asyncHandler(async (req, res) => {
    const { status, admin_note } = req.body || {};
    if (!["approved", "paid", "rejected"].includes(status))
      throw new HttpError(400, "Invalid status");

    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      const { rows: wdRows } = await client.query(
        "SELECT * FROM withdrawals WHERE id = $1 FOR UPDATE",
        [req.params.id]
      );
      const wd = wdRows[0];
      if (!wd) throw new HttpError(404, "Withdrawal not found");

      if (status === "paid" && wd.status !== "paid") {
        // Funds were already reserved out of available at request time.
        await client.query(
          "UPDATE wallets SET total_withdrawn = total_withdrawn + $1, updated_at = now() WHERE user_id = $2",
          [wd.amount, wd.user_id]
        );
        await client.query(
          "UPDATE wallet_transactions SET status = 'withdrawn' WHERE user_id = $1 AND type = 'withdrawal' AND status = 'pending' AND amount = $2",
          [wd.user_id, -Number(wd.amount)]
        );
      } else if (status === "rejected" && wd.status !== "rejected" && wd.status !== "paid") {
        // Refund the reserved amount back to available.
        await client.query(
          "UPDATE wallets SET available_balance = available_balance + $1, updated_at = now() WHERE user_id = $2",
          [wd.amount, wd.user_id]
        );
        await client.query(
          "UPDATE wallet_transactions SET status = 'cancelled' WHERE user_id = $1 AND type = 'withdrawal' AND status = 'pending' AND amount = $2",
          [wd.user_id, -Number(wd.amount)]
        );
      }

      const { rows } = await client.query(
        "UPDATE withdrawals SET status = $1, admin_note = $2, processed_at = now() WHERE id = $3 RETURNING *",
        [status, admin_note ?? null, req.params.id]
      );
      await client.query("COMMIT");
      res.json(rows[0]);
    } catch (err) {
      await client.query("ROLLBACK");
      throw err;
    } finally {
      client.release();
    }
  })
);

export default r;
