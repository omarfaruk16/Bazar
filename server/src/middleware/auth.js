import { HttpError } from "../lib/util.js";

/**
 * Guards admin/write routes with a shared bearer token (ADMIN_API_TOKEN).
 * The admin panel sends `Authorization: Bearer <token>`.
 *
 * For a production multi-admin setup, swap this for Supabase JWT verification
 * plus a `profiles.role = 'admin'` check.
 */
export function requireAdmin(req, _res, next) {
  const token = (req.headers.authorization || "").replace(/^Bearer\s+/i, "");
  const expected = process.env.ADMIN_API_TOKEN;
  if (!expected) return next(new HttpError(500, "ADMIN_API_TOKEN not configured"));
  if (token !== expected) return next(new HttpError(401, "Unauthorized"));
  next();
}
