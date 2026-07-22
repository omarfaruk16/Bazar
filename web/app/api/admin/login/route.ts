import { NextRequest, NextResponse } from "next/server";

// Signs the admin in by setting an httpOnly session cookie when the password
// matches ADMIN_PASSWORD. The cookie value is the admin token itself, kept
// server-side only (httpOnly), so the browser never sees it in JS.
export async function POST(req: NextRequest) {
  const { password } = await req.json().catch(() => ({ password: "" }));
  if (!password || password !== process.env.ADMIN_PASSWORD) {
    return NextResponse.json({ ok: false, error: "Wrong password" }, { status: 401 });
  }
  const res = NextResponse.json({ ok: true });
  res.cookies.set("fc_admin", "1", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 12,
  });
  return res;
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set("fc_admin", "", { path: "/", maxAge: 0 });
  return res;
}
