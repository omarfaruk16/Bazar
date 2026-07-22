"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Btn, Input, ErrorNote } from "./ui";

export default function AdminLogin() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    const res = await fetch("/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
    setBusy(false);
    if (res.ok) router.refresh();
    else setErr("Incorrect password");
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-cream p-4">
      <form onSubmit={submit} className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-card">
        <div className="mb-5 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-primary text-white">
            🛒
          </div>
          <h1 className="text-xl font-extrabold text-ink">FreshCart Admin</h1>
          <p className="text-sm text-muted">Sign in to manage your store</p>
        </div>
        <div className="space-y-3">
          <Input
            type="password"
            placeholder="Admin password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoFocus
          />
          <ErrorNote error={err} />
          <Btn type="submit" disabled={busy} className="w-full">
            {busy ? "Signing in…" : "Sign in"}
          </Btn>
        </div>
        <p className="mt-4 text-center text-[11px] text-muted">
          Default dev password: <code>admin123</code> (change ADMIN_PASSWORD)
        </p>
      </form>
    </div>
  );
}
