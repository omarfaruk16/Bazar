// Browser client for the storefront account/wallet/referral API.
// Calls go through the /api/backend/* proxy (see next.config.mjs rewrites),
// which forwards to the Express server. The signed-in user is identified by
// the `x-user-id` header — a DEV STUB stored in localStorage until real
// Supabase auth is wired. Swapping to JWT only touches this file + the server
// requireUser middleware.

const BASE = "/api/backend";
const USER_KEY = "fc_user_id";
const PROFILE_KEY = "fc_user";

export type SessionUser = {
  id: string;
  full_name?: string | null;
  phone?: string | null;
  referral_code: string;
};

export function getUserId(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(USER_KEY);
}

export function getSessionUser(): SessionUser | null {
  if (typeof window === "undefined") return null;
  const raw = localStorage.getItem(PROFILE_KEY);
  return raw ? (JSON.parse(raw) as SessionUser) : null;
}

export function setSession(p: SessionUser) {
  localStorage.setItem(USER_KEY, p.id);
  localStorage.setItem(PROFILE_KEY, JSON.stringify(p));
}

export function clearSession() {
  localStorage.removeItem(USER_KEY);
  localStorage.removeItem(PROFILE_KEY);
}

async function req<T>(path: string, init?: RequestInit): Promise<T> {
  const uid = getUserId();
  const res = await fetch(`${BASE}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(uid ? { "x-user-id": uid } : {}),
      ...(init?.headers || {}),
    },
  });
  if (!res.ok) {
    let msg = `Request failed (${res.status})`;
    try {
      msg = (await res.json()).error || msg;
    } catch {}
    throw new Error(msg);
  }
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

// ── Types ────────────────────────────────────────────────────────────────
export type Wallet = {
  available_balance: string | number;
  pending_balance: string | number;
  total_earned: string | number;
  total_withdrawn: string | number;
};
export type MeResponse = {
  profile: SessionUser & { created_at: string; referred_by: string | null };
  wallet: Wallet;
  stats: { total_referrals: number; active_referrals: number };
};
export type ReferralRow = {
  id: string;
  full_name: string | null;
  phone: string | null;
  created_at: string;
  earned: string | number;
  orders: string | number;
};
export type WalletTxn = {
  id: string;
  type: string;
  amount: string | number;
  status: string;
  note: string | null;
  referred_name: string | null;
  available_at: string | null;
  created_at: string;
};
export type Withdrawal = {
  id: string;
  amount: string | number;
  method: string | null;
  status: string;
  admin_note: string | null;
  created_at: string;
};
export type Program = {
  is_active: boolean;
  commission_percent: string | number;
  min_order_amount: string | number;
  max_commission_per_order: string | number | null;
  hold_days: number;
  commission_scope: string;
  eligible_days: number | null;
  min_withdrawal: string | number;
  terms: string | null;
};

// ── Calls ──────────────────────────────────────────────────────────────────
export const account = {
  program: () => req<Program>("/account/program"),
  register: (body: { full_name?: string; email?: string; phone?: string; referral_code?: string }) =>
    req<SessionUser & { referred_by: string | null }>("/account/register", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  me: () => req<MeResponse>("/account/me"),
  referrals: () => req<ReferralRow[]>("/account/me/referrals"),
  transactions: () => req<WalletTxn[]>("/account/me/transactions"),
  withdrawals: () => req<Withdrawal[]>("/account/me/withdrawals"),
  requestWithdrawal: (body: { amount: number; method?: string; details?: unknown }) =>
    req<Withdrawal>("/account/me/withdrawals", { method: "POST", body: JSON.stringify(body) }),
};

export const num = (v: string | number | null | undefined) => Number(v ?? 0);
