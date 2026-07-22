import { Router } from "express";
import { query } from "../lib/db.js";
import { requireAdmin } from "../middleware/auth.js";
import { asyncHandler, HttpError } from "../lib/util.js";

const r = Router();

r.get(
  "/",
  asyncHandler(async (req, res) => {
    const clauses = [];
    if (req.query.active === "true") clauses.push("is_active = true");
    const where = clauses.length ? `WHERE ${clauses.join(" AND ")}` : "";
    const { rows } = await query(`SELECT * FROM coupons ${where} ORDER BY created_at DESC`, []);
    res.json(rows);
  })
);

r.post(
  "/",
  requireAdmin,
  asyncHandler(async (req, res) => {
    const b = req.body || {};
    if (b.code) b.code = String(b.code).toUpperCase();
    const { rows } = await query(
      `INSERT INTO coupons
         (code, title, description, discount_type, discount_value, applies_to,
          category_ids, product_ids, min_order_amount, max_discount,
          usage_limit, per_user_limit, is_active, starts_at, ends_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)
       RETURNING *`,
      [
        b.code, b.title ?? null, b.description ?? null,
        b.discount_type ?? "percent", Number(b.discount_value ?? 0),
        b.applies_to ?? "all",
        b.category_ids ?? [], b.product_ids ?? [],
        Number(b.min_order_amount ?? 0), b.max_discount ?? null,
        b.usage_limit ?? null, b.per_user_limit ?? null,
        b.is_active ?? true, b.starts_at ?? null, b.ends_at ?? null,
      ]
    );
    res.status(201).json(rows[0]);
  })
);

r.put(
  "/:id",
  requireAdmin,
  asyncHandler(async (req, res) => {
    const b = req.body || {};
    if (b.code) b.code = String(b.code).toUpperCase();
    const allowed = [
      "code","title","description","discount_type","discount_value","applies_to",
      "category_ids","product_ids","min_order_amount","max_discount",
      "usage_limit","per_user_limit","is_active","starts_at","ends_at",
    ];
    const sets = [];
    const params = [];
    for (const key of allowed) {
      if (key in b) { params.push(b[key]); sets.push(`${key} = $${params.length}`); }
    }
    if (!sets.length) throw new HttpError(400, "No fields to update");
    params.push(req.params.id);
    const { rows } = await query(
      `UPDATE coupons SET ${sets.join(", ")} WHERE id = $${params.length} RETURNING *`,
      params
    );
    if (!rows[0]) throw new HttpError(404, "Coupon not found");
    res.json(rows[0]);
  })
);

r.delete(
  "/:id",
  requireAdmin,
  asyncHandler(async (req, res) => {
    await query("DELETE FROM coupons WHERE id = $1", [req.params.id]);
    res.status(204).end();
  })
);

// ---------------------------------------------------------------------------
// Coupon validation engine — pure business logic, no Supabase dependency
// ---------------------------------------------------------------------------
r.post(
  "/validate",
  asyncHandler(async (req, res) => {
    const { code, subtotal = 0, items = [] } = req.body || {};
    if (!code) return res.json({ ok: false, discount: 0, message: "Enter a coupon code." });

    const { rows } = await query(
      "SELECT * FROM coupons WHERE code = $1",
      [String(code).toUpperCase()]
    );
    const c = rows[0];

    if (!c || !c.is_active)
      return res.json({ ok: false, discount: 0, message: "Invalid coupon code." });

    const now = new Date();
    if (c.starts_at && new Date(c.starts_at) > now)
      return res.json({ ok: false, discount: 0, message: "This coupon isn't active yet." });
    if (c.ends_at && new Date(c.ends_at) < now)
      return res.json({ ok: false, discount: 0, message: "This coupon has expired." });
    if (c.usage_limit != null && c.used_count >= c.usage_limit)
      return res.json({ ok: false, discount: 0, message: "This coupon has been fully redeemed." });
    if (Number(subtotal) < Number(c.min_order_amount || 0))
      return res.json({
        ok: false,
        discount: 0,
        message: `Spend ৳${c.min_order_amount} to use ${c.code}.`,
      });

    let eligible = Number(subtotal);
    if (c.applies_to === "category") {
      eligible = items
        .filter((it) => (c.category_ids || []).includes(it.categoryId))
        .reduce((s, it) => s + it.price * it.qty, 0);
    } else if (c.applies_to === "product") {
      eligible = items
        .filter((it) => (c.product_ids || []).includes(it.productId))
        .reduce((s, it) => s + it.price * it.qty, 0);
    }

    if (c.applies_to !== "all" && eligible <= 0)
      return res.json({ ok: false, discount: 0, message: "No eligible items for this coupon." });

    if (c.discount_type === "free_shipping")
      return res.json({ ok: true, code: c.code, discount: 0, freeShipping: true, message: "Free delivery applied!" });

    let discount =
      c.discount_type === "percent"
        ? (eligible * Number(c.discount_value)) / 100
        : Number(c.discount_value);
    if (c.max_discount != null) discount = Math.min(discount, Number(c.max_discount));
    discount = Math.min(discount, Number(subtotal));

    res.json({
      ok: true,
      code: c.code,
      discount: Math.round(discount),
      message: `${c.code} applied — you saved ৳${Math.round(discount)}!`,
    });
  })
);

export default r;
