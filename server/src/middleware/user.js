import { HttpError } from "../lib/util.js";

/**
 * Identifies the current storefront user.
 *
 * DEV STUB: reads the user's profile id from the `x-user-id` header (set by the
 * browser from localStorage). When real auth lands, replace the body of this
 * function with Supabase JWT verification:
 *
 *   const token = (req.headers.authorization||"").replace(/^Bearer\s+/i,"");
 *   const { data } = await supabase.auth.getUser(token);
 *   req.userId = data.user?.id;
 *
 * The rest of the account/referral code depends only on `req.userId`, so the
 * swap is isolated to this file.
 */
export function requireUser(req, _res, next) {
  const id = req.headers["x-user-id"];
  if (!id || typeof id !== "string") {
    return next(new HttpError(401, "Not signed in"));
  }
  req.userId = id;
  next();
}
