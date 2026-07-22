"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import PageHeader from "@/components/PageHeader";
import { taka } from "@/lib/format";
import {
  account,
  getSessionUser,
  setSession,
  clearSession,
  num,
  type MeResponse,
  type ReferralRow,
  type WalletTxn,
  type Withdrawal,
  type Program,
} from "@/lib/accountApi";

export default function WalletPage() {
  const [ready, setReady] = useState(false);
  const [hasSession, setHasSession] = useState(false);

  useEffect(() => {
    setHasSession(!!getSessionUser());
    setReady(true);
  }, []);

  if (!ready) return null;

  return (
    <main>
      <PageHeader title="My Wallet" subtitle="Referral income & balance" />
      {hasSession ? (
        <Dashboard onSignOut={() => setHasSession(false)} />
      ) : (
        <DevSignIn onDone={() => setHasSession(true)} />
      )}
      <div className="h-8" />
    </main>
  );
}

// ---------------------------------------------------------------------------
// DEV sign-in / register (stand-in until real auth is wired)
// ---------------------------------------------------------------------------
function DevSignIn({ onDone }: { onDone: () => void }) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [ref, setRef] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    // Pre-fill referral code from a ?ref=CODE share link.
    const p = new URLSearchParams(window.location.search).get("ref");
    if (p) setRef(p.toUpperCase());
  }, []);

  async function submit() {
    setBusy(true);
    setErr(null);
    try {
      const p = await account.register({
        full_name: name || undefined,
        phone: phone || undefined,
        referral_code: ref || undefined,
      });
      setSession({ id: p.id, full_name: p.full_name, phone: p.phone, referral_code: p.referral_code });
      onDone();
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-4 mt-4 rounded-2xl bg-white p-5 shadow-card md:mx-0">
      <div className="mb-3 rounded-lg bg-amber-50 px-3 py-2 text-[11px] text-amber-800">
        Dev mode: no login is wired yet, so this creates a test account. It generates your unique
        referral code and (optionally) links you to whoever referred you.
      </div>
      <h2 className="text-lg font-bold text-ink">Create your account</h2>
      <div className="mt-4 space-y-3">
        <label className="block">
          <span className="mb-1 block text-xs font-semibold text-ink/70">Name</span>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name"
            className="w-full rounded-xl border border-black/10 bg-white px-3 py-2.5 text-sm outline-none focus:border-primary" />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-semibold text-ink/70">Phone</span>
          <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="01XXXXXXXXX"
            className="w-full rounded-xl border border-black/10 bg-white px-3 py-2.5 text-sm outline-none focus:border-primary" />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-semibold text-ink/70">Referral code (optional)</span>
          <input value={ref} onChange={(e) => setRef(e.target.value.toUpperCase())} placeholder="Friend's code"
            className="w-full rounded-xl border border-black/10 bg-white px-3 py-2.5 text-sm uppercase outline-none focus:border-primary" />
        </label>
        {err && <p className="text-xs font-medium text-accent">{err}</p>}
        <button onClick={submit} disabled={busy} className="btn-primary w-full disabled:opacity-50">
          {busy ? "Creating…" : "Create account"}
        </button>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Wallet + referral dashboard
// ---------------------------------------------------------------------------
function Dashboard({ onSignOut }: { onSignOut: () => void }) {
  const [me, setMe] = useState<MeResponse | null>(null);
  const [refs, setRefs] = useState<ReferralRow[]>([]);
  const [txns, setTxns] = useState<WalletTxn[]>([]);
  const [wds, setWds] = useState<Withdrawal[]>([]);
  const [program, setProgram] = useState<Program | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [tab, setTab] = useState<"referrals" | "history">("referrals");

  const load = useCallback(async () => {
    try {
      const [m, r, t, w, p] = await Promise.all([
        account.me(),
        account.referrals(),
        account.transactions(),
        account.withdrawals(),
        account.program(),
      ]);
      setMe(m);
      setRefs(r);
      setTxns(t);
      setWds(w);
      setProgram(p);
    } catch (e) {
      setErr((e as Error).message);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  function signOut() {
    clearSession();
    onSignOut();
  }

  if (err)
    return (
      <div className="mx-4 mt-4 rounded-2xl bg-accent/10 p-4 text-sm text-accent md:mx-0">
        {err}{" "}
        <button onClick={signOut} className="font-semibold underline">
          Reset account
        </button>
      </div>
    );

  if (!me) return <div className="mx-4 mt-6 text-sm text-muted md:mx-0">Loading…</div>;

  const code = me.profile.referral_code;
  const shareLink =
    typeof window !== "undefined" ? `${window.location.origin}/wallet?ref=${code}` : "";
  const available = num(me.wallet.available_balance);
  const pending = num(me.wallet.pending_balance);

  async function copy() {
    await navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  async function share() {
    const text = `Join FreshCart with my referral code ${code} and shop fresh groceries! ${shareLink}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: "FreshCart", text, url: shareLink });
      } catch {}
    } else {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    }
  }

  return (
    <div className="mx-4 mt-4 space-y-4 md:mx-0">
      {/* Balance cards */}
      <div className="grid grid-cols-2 gap-3">
        <BalanceCard
          label="Available"
          value={taka(available)}
          hint="Withdrawable income"
          tone="primary"
        />
        <BalanceCard
          label="Stock money"
          value={taka(pending)}
          hint="Held, releasing soon"
          tone="amber"
        />
        <BalanceCard label="Total earned" value={taka(num(me.wallet.total_earned))} hint="All-time" />
        <BalanceCard
          label="Withdrawn"
          value={taka(num(me.wallet.total_withdrawn))}
          hint="Paid out"
        />
      </div>

      {/* Withdraw */}
      <WithdrawBox
        available={available}
        minWithdrawal={num(program?.min_withdrawal)}
        onDone={load}
      />

      {/* Referral code card */}
      <div className="rounded-2xl bg-primary p-5 text-white shadow-card">
        <p className="text-sm/relaxed opacity-90">Your referral code</p>
        <div className="mt-1 flex items-center gap-3">
          <span className="font-mono text-3xl font-extrabold tracking-widest">{code}</span>
          <button
            onClick={copy}
            className="rounded-lg bg-white/20 px-3 py-1 text-xs font-semibold backdrop-blur hover:bg-white/30"
          >
            {copied ? "Copied!" : "Copy"}
          </button>
        </div>
        <p className="mt-2 text-xs opacity-90">
          {program
            ? `Earn ${num(program.commission_percent)}% when friends who use your code shop${
                num(program.min_order_amount) > 0
                  ? ` (orders over ${taka(num(program.min_order_amount))})`
                  : ""
              }.`
            : "Share your code and earn on every referred order."}
        </p>
        <button
          onClick={share}
          className="mt-3 w-full rounded-xl bg-white py-2.5 text-sm font-bold text-primary"
        >
          Share &amp; earn
        </button>
      </div>

      {/* Referral stats */}
      <div className="grid grid-cols-2 gap-3">
        <StatCard label="Total referrals" value={me.stats.total_referrals} />
        <StatCard label="Active (ordered)" value={me.stats.active_referrals} />
      </div>

      {/* Tabs */}
      <div className="flex gap-2">
        <TabBtn active={tab === "referrals"} onClick={() => setTab("referrals")}>
          My referrals
        </TabBtn>
        <TabBtn active={tab === "history"} onClick={() => setTab("history")}>
          Wallet history
        </TabBtn>
      </div>

      {tab === "referrals" ? (
        <ReferralList refs={refs} />
      ) : (
        <HistoryList txns={txns} wds={wds} />
      )}

      <button onClick={signOut} className="mt-2 w-full text-center text-xs font-medium text-muted">
        Switch / reset account (dev)
      </button>
    </div>
  );
}

function BalanceCard({
  label,
  value,
  hint,
  tone,
}: {
  label: string;
  value: string;
  hint: string;
  tone?: "primary" | "amber";
}) {
  const color =
    tone === "primary" ? "text-primary" : tone === "amber" ? "text-amber-600" : "text-ink";
  return (
    <div className="rounded-2xl bg-white p-4 shadow-card">
      <p className="text-xs font-semibold text-muted">{label}</p>
      <p className={`mt-1 text-2xl font-extrabold ${color}`}>{value}</p>
      <p className="text-[11px] text-faint">{hint}</p>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-2xl bg-white p-4 shadow-card">
      <p className="text-2xl font-extrabold text-ink">{value}</p>
      <p className="text-xs text-muted">{label}</p>
    </div>
  );
}

function TabBtn({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={`flex-1 rounded-xl px-3 py-2 text-sm font-semibold transition ${
        active ? "bg-ink text-white" : "bg-white text-ink/70 shadow-card"
      }`}
    >
      {children}
    </button>
  );
}

function WithdrawBox({
  available,
  minWithdrawal,
  onDone,
}: {
  available: number;
  minWithdrawal: number;
  onDone: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState("bkash");
  const [numberField, setNumberField] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function submit() {
    setBusy(true);
    setMsg(null);
    try {
      await account.requestWithdrawal({
        amount: Number(amount),
        method,
        details: { number: numberField },
      });
      setMsg({ ok: true, text: "Withdrawal requested. You'll be paid after review." });
      setAmount("");
      setNumberField("");
      setOpen(false);
      onDone();
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-2xl bg-white p-4 shadow-card">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-bold text-ink">Withdraw income</p>
          <p className="text-xs text-muted">Min {taka(minWithdrawal)} · from available balance</p>
        </div>
        <button
          onClick={() => setOpen((o) => !o)}
          disabled={available <= 0}
          className="rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white disabled:opacity-40"
        >
          Withdraw
        </button>
      </div>
      {open && (
        <div className="mt-3 space-y-2 border-t border-black/5 pt-3">
          <input
            inputMode="numeric"
            value={amount}
            onChange={(e) => setAmount(e.target.value.replace(/[^0-9.]/g, ""))}
            placeholder={`Amount (max ${taka(available)})`}
            className="w-full rounded-xl border border-black/10 px-3 py-2.5 text-sm outline-none focus:border-primary"
          />
          <div className="flex gap-2">
            <select
              value={method}
              onChange={(e) => setMethod(e.target.value)}
              className="rounded-xl border border-black/10 px-3 py-2.5 text-sm outline-none focus:border-primary"
            >
              <option value="bkash">bKash</option>
              <option value="nagad">Nagad</option>
              <option value="rocket">Rocket</option>
              <option value="bank">Bank</option>
            </select>
            <input
              value={numberField}
              onChange={(e) => setNumberField(e.target.value)}
              placeholder="Account / number"
              className="flex-1 rounded-xl border border-black/10 px-3 py-2.5 text-sm outline-none focus:border-primary"
            />
          </div>
          <button
            onClick={submit}
            disabled={busy || !amount}
            className="btn-primary w-full disabled:opacity-50"
          >
            {busy ? "Requesting…" : "Request withdrawal"}
          </button>
        </div>
      )}
      {msg && (
        <p className={`mt-2 text-xs font-medium ${msg.ok ? "text-primary" : "text-accent"}`}>
          {msg.text}
        </p>
      )}
    </div>
  );
}

function ReferralList({ refs }: { refs: ReferralRow[] }) {
  if (!refs.length)
    return (
      <div className="rounded-2xl bg-white p-6 text-center text-sm text-muted shadow-card">
        No referrals yet. Share your code to start earning!
      </div>
    );
  return (
    <div className="divide-y divide-black/5 overflow-hidden rounded-2xl bg-white shadow-card">
      {refs.map((r) => (
        <div key={r.id} className="flex items-center gap-3 p-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/15 font-bold text-primary">
            {(r.full_name || "U").charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-ink">{r.full_name || "User"}</p>
            <p className="text-xs text-muted">
              Joined {new Date(r.created_at).toLocaleDateString()} · {num(r.orders)} order
              {num(r.orders) === 1 ? "" : "s"}
            </p>
          </div>
          <span className="text-sm font-bold text-primary">+{taka(num(r.earned))}</span>
        </div>
      ))}
    </div>
  );
}

function HistoryList({ txns, wds }: { txns: WalletTxn[]; wds: Withdrawal[] }) {
  const labelFor = (t: WalletTxn) => {
    if (t.type === "referral_commission")
      return `Commission${t.referred_name ? ` · ${t.referred_name}` : ""}`;
    if (t.type === "withdrawal") return "Withdrawal";
    if (t.type === "adjustment") return "Adjustment";
    return t.type;
  };
  const statusTone = (s: string) =>
    s === "available" || s === "withdrawn"
      ? "text-primary"
      : s === "pending"
      ? "text-amber-600"
      : "text-muted";

  return (
    <div className="space-y-4">
      <div className="divide-y divide-black/5 overflow-hidden rounded-2xl bg-white shadow-card">
        {txns.length === 0 && <p className="p-6 text-center text-sm text-muted">No transactions yet.</p>}
        {txns.map((t) => {
          const amt = num(t.amount);
          return (
            <div key={t.id} className="flex items-center gap-3 p-4">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-ink">{labelFor(t)}</p>
                <p className={`text-xs ${statusTone(t.status)}`}>
                  {t.status}
                  {t.status === "pending" && t.available_at
                    ? ` · releases ${new Date(t.available_at).toLocaleDateString()}`
                    : ""}
                </p>
              </div>
              <span className={`text-sm font-bold ${amt < 0 ? "text-accent" : "text-primary"}`}>
                {amt < 0 ? "−" : "+"}
                {taka(Math.abs(amt))}
              </span>
            </div>
          );
        })}
      </div>

      {wds.length > 0 && (
        <div>
          <p className="mb-2 text-xs font-semibold text-muted">Withdrawal requests</p>
          <div className="divide-y divide-black/5 overflow-hidden rounded-2xl bg-white shadow-card">
            {wds.map((w) => (
              <div key={w.id} className="flex items-center gap-3 p-4">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-ink">
                    {taka(num(w.amount))} · {w.method || "—"}
                  </p>
                  <p className="text-xs text-muted">
                    {new Date(w.created_at).toLocaleDateString()}
                    {w.admin_note ? ` · ${w.admin_note}` : ""}
                  </p>
                </div>
                <span
                  className={`chip text-xs ${
                    w.status === "paid"
                      ? "bg-primary/10 text-primary"
                      : w.status === "rejected"
                      ? "bg-accent/10 text-accent"
                      : "bg-amber-100 text-amber-700"
                  }`}
                >
                  {w.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      <Link href="/" className="block text-center text-xs font-medium text-muted">
        ← Back to shopping
      </Link>
    </div>
  );
}
