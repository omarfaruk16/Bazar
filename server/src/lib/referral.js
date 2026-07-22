import { query } from "./db.js";

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no ambiguous chars

function randomCode(len = 7) {
  let s = "";
  for (let i = 0; i < len; i++) s += ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
  return s;
}

/** Generate a referral code that isn't already taken. */
export async function generateReferralCode() {
  for (let attempt = 0; attempt < 8; attempt++) {
    const code = randomCode(7);
    const { rows } = await query("SELECT 1 FROM profiles WHERE referral_code = $1", [code]);
    if (!rows.length) return code;
  }
  return randomCode(10); // extremely unlikely fallback
}

/**
 * Credit a referral commission to the buyer's referrer, honouring the current
 * referral_settings. Runs inside the caller's transaction `client` so it commits
 * or rolls back atomically with the order. Best-effort: returns null when no
 * commission applies (no referrer, program off, below minimum, etc.).
 */
export async function creditReferralCommission(client, { buyerId, orderId, subtotal }) {
  if (!buyerId) return null;

  // Buyer profile (need referred_by + signup date).
  const { rows: buyerRows } = await client.query(
    "SELECT id, referred_by, created_at FROM profiles WHERE id = $1",
    [buyerId]
  );
  const buyer = buyerRows[0];
  if (!buyer || !buyer.referred_by) return null;

  // Program settings.
  const { rows: setRows } = await client.query("SELECT * FROM referral_settings WHERE id = true");
  const s = setRows[0];
  if (!s || !s.is_active) return null;

  if (Number(subtotal) < Number(s.min_order_amount || 0)) return null;

  // Eligibility window: referral only pays within N days of the buyer's signup.
  if (s.eligible_days != null) {
    const deadline = new Date(buyer.created_at);
    deadline.setDate(deadline.getDate() + Number(s.eligible_days));
    if (new Date() > deadline) return null;
  }

  // Scope: first order only vs every order.
  if (s.commission_scope === "first_order") {
    const { rows: cnt } = await client.query(
      "SELECT COUNT(*)::int AS n FROM orders WHERE user_id = $1 AND id <> $2",
      [buyerId, orderId]
    );
    if (cnt[0].n > 0) return null;
  }

  // Commission amount.
  let amount = (Number(subtotal) * Number(s.commission_percent)) / 100;
  if (s.max_commission_per_order != null) {
    amount = Math.min(amount, Number(s.max_commission_per_order));
  }
  amount = Math.round(amount * 100) / 100;
  if (amount <= 0) return null;

  const availableAt = new Date();
  availableAt.setDate(availableAt.getDate() + Number(s.hold_days || 0));

  // Ledger entry (held) + bump the referrer's wallet.
  await client.query("INSERT INTO wallets (user_id) VALUES ($1) ON CONFLICT DO NOTHING", [
    buyer.referred_by,
  ]);
  await client.query(
    `INSERT INTO wallet_transactions
       (user_id, type, amount, status, order_id, referred_user_id, note, available_at)
     VALUES ($1, 'referral_commission', $2, 'pending', $3, $4, $5, $6)`,
    [
      buyer.referred_by,
      amount,
      orderId,
      buyerId,
      `${s.commission_percent}% referral commission`,
      availableAt.toISOString(),
    ]
  );
  await client.query(
    `UPDATE wallets
       SET pending_balance = pending_balance + $1,
           total_earned    = total_earned + $1,
           updated_at = now()
     WHERE user_id = $2`,
    [amount, buyer.referred_by]
  );

  return { referrerId: buyer.referred_by, amount, availableAt };
}
