import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";

// Authenticated proxy: /api/admin/<path> → <BACKEND_URL>/api/<path>
// Requires the fc_admin session cookie, then injects the admin bearer token
// so the secret stays server-side. Streams request/response through, which
// covers JSON, multipart uploads and CSV downloads.
const BACKEND = process.env.BACKEND_URL || "http://localhost:4000";
const TOKEN = process.env.ADMIN_API_TOKEN || "";

async function guard() {
  const store = await cookies();
  return store.get("fc_admin")?.value === "1";
}

async function forward(req: NextRequest, path: string[]) {
  if (!(await guard())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const search = req.nextUrl.search;
  const url = `${BACKEND}/api/${path.join("/")}${search}`;

  const headers = new Headers();
  const ct = req.headers.get("content-type");
  if (ct) headers.set("content-type", ct);
  headers.set("authorization", `Bearer ${TOKEN}`);

  const method = req.method;
  const body =
    method === "GET" || method === "HEAD" ? undefined : await req.arrayBuffer();

  let upstream: Response;
  try {
    upstream = await fetch(url, {
      method,
      headers,
      body: body ? Buffer.from(body) : undefined,
    });
  } catch {
    return NextResponse.json(
      { error: "Backend API unreachable. Is the Express server running on port 4000?" },
      { status: 502 }
    );
  }

  const resHeaders = new Headers();
  const upCt = upstream.headers.get("content-type");
  if (upCt) resHeaders.set("content-type", upCt);
  const disp = upstream.headers.get("content-disposition");
  if (disp) resHeaders.set("content-disposition", disp);

  return new NextResponse(upstream.body, {
    status: upstream.status,
    headers: resHeaders,
  });
}

type Ctx = { params: Promise<{ path: string[] }> };
const handler = async (req: NextRequest, { params }: Ctx) =>
  forward(req, (await params).path);

export {
  handler as GET,
  handler as POST,
  handler as PUT,
  handler as PATCH,
  handler as DELETE,
};
