"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/adminApi";
import { Field, Input, Select, Btn, ErrorNote } from "@/components/admin/ui";

const taka = (n: unknown) => `৳${Number(n ?? 0).toLocaleString("en-BD", { maximumFractionDigits: 0 })}`;

type Settings = {
  is_active: boolean;
  commission_percent: number | string;
  min_order_amount: number | string;
  max_commission_per_order: number | string | null;
  hold_days: number;
  commission_scope: string;
  eligible_days: number | null;
  min_withdrawal: number | string;
  terms: string | null;
};
type Overview = {
  total_users: number;
  referred_users: number;
  total_commission: string;
  total_pending: string;
  total_available: string;
  total_withdrawn: string;
  pending_withdrawals: number;
};
type User = {
  id: string;
  full_name: string | null;
  phone: string | null;
  referral_code: string;
  referrer_name: string | null;
  available_balance: string;
  pending_balance: string;
  total_earned: string;
  total_withdrawn: string;
  referral_count: number;
};
type Withdrawal = {
  id: string;
  full_name: string | null;
  phone: string | null;
  amount: string;
  method: string | null;
  status: string;
  details: { number?: string } | null;
  created_at: string;
  admin_note: string | null;
};

export default function AdminReferralsPage() {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [overview, setOverview] = useState<Overview | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [wds, setWds] = useState<Withdrawal[]>([]);
  const [q, setQ] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  async function loadAll() {
    try {
      const [s, o, u, w] = await Promise.all([
        api.get<Settings>("referrals/settings"),
        api.get<Overview>("referrals/overview"),
        api.get<User[]>("referrals/users"),
        api.get<Withdrawal[]>("referrals/withdrawals"),
      ]);
      setSettings(s);
      setOverview(o);
      setUsers(u);
      setWds(w);
    } catch (e) {
      setErr((e as Error).message);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function saveSettings() {
    if (!settings) return;
    setErr(null);
    try {
      await api.put("referrals/settings", settings);
      setSaved(true);
      setTimeout(() => setSaved(false), 1500);
      loadAll();
    } catch (e) {
      setErr((e as Error).message);
    }
  }

  async function searchUsers() {
    const u = await api.get<User[]>(`referrals/users${q ? `?q=${encodeURIComponent(q)}` : ""}`);
    setUsers(u);
  }

  async function processWd(id: string, status: string) {
    let admin_note: string | undefined;
    if (status === "rejected") {
      admin_note = window.prompt("Reason for rejection (optional)") || undefined;
    }
    try {
      await api.put(`referrals/withdrawals/${id}`, { status, admin_note });
      loadAll();
    } catch (e) {
      setErr((e as Error).message);
    }
  }

  async function adjust(u: User) {
    const raw = window.prompt(`Adjust ${u.full_name || "user"}'s balance (＋credit / －debit). Amount:`);
    if (!raw) return;
    const amount = Number(raw);
    if (!amount) return;
    const note = window.prompt("Note:") || "Admin adjustment";
    try {
      await api.post(`referrals/users/${u.id}/adjust`, { amount, note });
      loadAll();
    } catch (e) {
      setErr((e as Error).message);
    }
  }

  const set = <K extends keyof Settings>(k: K, v: Settings[K]) =>
    setSettings((s) => (s ? { ...s, [k]: v } : s));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-ink">Referral program</h1>
        <p className="text-sm text-muted">Commission rules, payouts, and referrer balances</p>
      </div>

      <ErrorNote error={err} />

      {/* Overview */}
      {overview && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Stat label="Users" value={overview.total_users} />
          <Stat label="Referred users" value={overview.referred_users} />
          <Stat label="Commission paid out" value={taka(overview.total_commission)} />
          <Stat label="Held (stock money)" value={taka(overview.total_pending)} />
          <Stat label="Available balance" value={taka(overview.total_available)} />
          <Stat label="Total withdrawn" value={taka(overview.total_withdrawn)} />
          <Stat label="Pending withdrawals" value={overview.pending_withdrawals} highlight={overview.pending_withdrawals > 0} />
        </div>
      )}

      {/* Settings */}
      {settings && (
        <div className="rounded-2xl bg-white p-5 shadow-card">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-bold text-ink">Program settings</h2>
            <label className="flex items-center gap-2 text-sm font-medium">
              <input
                type="checkbox"
                checked={settings.is_active}
                onChange={(e) => set("is_active", e.target.checked)}
                className="h-4 w-4 accent-primary"
              />
              {settings.is_active ? "Active" : "Paused"}
            </label>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Field label="Commission %" hint="Percent of each eligible order">
              <Input
                type="number"
                step="0.1"
                value={String(settings.commission_percent)}
                onChange={(e) => set("commission_percent", e.target.value)}
              />
            </Field>
            <Field label="Minimum order amount (৳)" hint="Order must reach this to pay out">
              <Input
                type="number"
                value={String(settings.min_order_amount)}
                onChange={(e) => set("min_order_amount", e.target.value)}
              />
            </Field>
            <Field label="Max commission / order (৳)" hint="Blank = no cap">
              <Input
                type="number"
                value={settings.max_commission_per_order == null ? "" : String(settings.max_commission_per_order)}
                onChange={(e) =>
                  set("max_commission_per_order", e.target.value === "" ? null : e.target.value)
                }
              />
            </Field>
            <Field label="Hold timeline (days)" hint="Days before 'stock money' releases to withdrawable">
              <Input
                type="number"
                value={String(settings.hold_days)}
                onChange={(e) => set("hold_days", Number(e.target.value))}
              />
            </Field>
            <Field label="Commission scope">
              <Select
                value={settings.commission_scope}
                onChange={(e) => set("commission_scope", e.target.value)}
              >
                <option value="every_order">Every order by a referred user</option>
                <option value="first_order">First order only</option>
              </Select>
            </Field>
            <Field label="Eligibility window (days)" hint="Referral pays only N days after signup. Blank = forever">
              <Input
                type="number"
                value={settings.eligible_days == null ? "" : String(settings.eligible_days)}
                onChange={(e) =>
                  set("eligible_days", e.target.value === "" ? null : Number(e.target.value))
                }
              />
            </Field>
            <Field label="Minimum withdrawal (৳)">
              <Input
                type="number"
                value={String(settings.min_withdrawal)}
                onChange={(e) => set("min_withdrawal", e.target.value)}
              />
            </Field>
          </div>
          <div className="mt-4">
            <Field label="Program terms (shown to users)">
              <textarea
                value={settings.terms ?? ""}
                onChange={(e) => set("terms", e.target.value)}
                rows={2}
                className="w-full rounded-lg border border-black/10 bg-white px-3 py-2 text-sm outline-none focus:border-primary"
              />
            </Field>
          </div>
          <div className="mt-4 flex items-center gap-3">
            <Btn onClick={saveSettings}>Save settings</Btn>
            {saved && <span className="text-sm font-medium text-primary">Saved ✓</span>}
          </div>
        </div>
      )}

      {/* Withdrawals */}
      <div className="rounded-2xl bg-white p-5 shadow-card">
        <h2 className="mb-3 font-bold text-ink">Withdrawal requests</h2>
        {wds.length === 0 ? (
          <p className="text-sm text-muted">No withdrawal requests.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead>
                <tr className="text-left text-xs text-muted">
                  <th className="p-2">User</th>
                  <th className="p-2">Amount</th>
                  <th className="p-2">Method</th>
                  <th className="p-2">Requested</th>
                  <th className="p-2">Status</th>
                  <th className="p-2">Actions</th>
                </tr>
              </thead>
              <tbody>
                {wds.map((w) => (
                  <tr key={w.id} className="border-t border-black/5">
                    <td className="p-2">
                      <div className="font-medium text-ink">{w.full_name || "—"}</div>
                      <div className="text-xs text-muted">{w.phone}</div>
                    </td>
                    <td className="p-2 font-bold">{taka(w.amount)}</td>
                    <td className="p-2">
                      {w.method}
                      {w.details?.number ? <div className="text-xs text-muted">{w.details.number}</div> : null}
                    </td>
                    <td className="p-2 text-xs text-muted">{new Date(w.created_at).toLocaleDateString()}</td>
                    <td className="p-2">
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                          w.status === "paid"
                            ? "bg-primary/10 text-primary"
                            : w.status === "rejected"
                            ? "bg-accent/10 text-accent"
                            : "bg-amber-100 text-amber-700"
                        }`}
                      >
                        {w.status}
                      </span>
                    </td>
                    <td className="p-2">
                      {w.status === "requested" || w.status === "approved" ? (
                        <div className="flex gap-1">
                          <button
                            onClick={() => processWd(w.id, "paid")}
                            className="rounded-lg bg-primary px-2.5 py-1 text-xs font-semibold text-white"
                          >
                            Mark paid
                          </button>
                          <button
                            onClick={() => processWd(w.id, "rejected")}
                            className="rounded-lg bg-accent/10 px-2.5 py-1 text-xs font-semibold text-accent"
                          >
                            Reject
                          </button>
                        </div>
                      ) : (
                        <span className="text-xs text-muted">{w.admin_note || "—"}</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Users / referrers */}
      <div className="rounded-2xl bg-white p-5 shadow-card">
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="font-bold text-ink">Users &amp; balances</h2>
          <div className="flex gap-2">
            <Input
              placeholder="Search name / phone / code"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && searchUsers()}
              className="w-56"
            />
            <Btn variant="ghost" onClick={searchUsers}>
              Search
            </Btn>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-sm">
            <thead>
              <tr className="text-left text-xs text-muted">
                <th className="p-2">User</th>
                <th className="p-2">Code</th>
                <th className="p-2">Referred by</th>
                <th className="p-2"># Refs</th>
                <th className="p-2">Available</th>
                <th className="p-2">Held</th>
                <th className="p-2">Earned</th>
                <th className="p-2"></th>
              </tr>
            </thead>
            <tbody>
              {users.length === 0 && (
                <tr>
                  <td colSpan={8} className="p-4 text-center text-muted">
                    No users yet.
                  </td>
                </tr>
              )}
              {users.map((u) => (
                <tr key={u.id} className="border-t border-black/5">
                  <td className="p-2">
                    <div className="font-medium text-ink">{u.full_name || "—"}</div>
                    <div className="text-xs text-muted">{u.phone}</div>
                  </td>
                  <td className="p-2 font-mono text-xs">{u.referral_code}</td>
                  <td className="p-2 text-xs text-muted">{u.referrer_name || "—"}</td>
                  <td className="p-2">{u.referral_count}</td>
                  <td className="p-2 font-semibold text-primary">{taka(u.available_balance)}</td>
                  <td className="p-2 text-amber-600">{taka(u.pending_balance)}</td>
                  <td className="p-2">{taka(u.total_earned)}</td>
                  <td className="p-2">
                    <button
                      onClick={() => adjust(u)}
                      className="rounded-lg bg-black/5 px-2.5 py-1 text-xs font-semibold hover:bg-black/10"
                    >
                      Adjust
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function Stat({
  label,
  value,
  highlight,
}: {
  label: string;
  value: string | number;
  highlight?: boolean;
}) {
  return (
    <div className={`rounded-2xl p-4 shadow-card ${highlight ? "bg-amber-50" : "bg-white"}`}>
      <div className="text-xl font-extrabold text-ink">{value}</div>
      <div className="text-xs text-muted">{label}</div>
    </div>
  );
}
