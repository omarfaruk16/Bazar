import { Router } from "express";
import { query } from "../lib/db.js";
import { requireAdmin } from "../middleware/auth.js";
import { asyncHandler, HttpError } from "../lib/util.js";

const r = Router();

// ── Sections engine ─────────────────────────────────────────────────────────
const ORDER_MAP = {
  newest:       "p.created_at DESC",
  price_asc:    "p.price ASC",
  price_desc:   "p.price DESC",
  best_selling: "p.sales_count DESC",
  most_viewed:  "p.view_count DESC",
  top_rated:    "p.rating DESC",
  discount:     "(p.price - COALESCE(p.sale_price, p.price)) / NULLIF(p.price, 0) DESC NULLS LAST",
};

async function resolveProducts(conditions = {}, sortBy = "newest", limit = 12) {
  const clauses = ["p.is_active = true"];
  const params = [];

  if (conditions.category_ids?.length) {
    params.push(conditions.category_ids);
    clauses.push(`p.category_id = ANY($${params.length}::uuid[])`);
  }
  if (conditions.on_sale)   clauses.push("p.sale_price IS NOT NULL AND p.sale_price < p.price");
  if (conditions.featured)  clauses.push("p.is_featured = true");
  if (conditions.in_stock)  clauses.push("p.stock > 0");

  if (typeof conditions.min_price === "number") {
    params.push(conditions.min_price);
    clauses.push(`p.price >= $${params.length}`);
  }
  if (typeof conditions.max_price === "number") {
    params.push(conditions.max_price);
    clauses.push(`p.price <= $${params.length}`);
  }
  if (typeof conditions.min_rating === "number") {
    params.push(conditions.min_rating);
    clauses.push(`p.rating >= $${params.length}`);
  }
  if (conditions.tags?.length) {
    params.push(conditions.tags);
    clauses.push(`p.tags && $${params.length}::text[]`);
  }
  if (conditions.created_within_days) {
    const since = new Date();
    since.setDate(since.getDate() - Number(conditions.created_within_days));
    params.push(since.toISOString());
    clauses.push(`p.created_at >= $${params.length}`);
  }

  const orderBy = ORDER_MAP[sortBy] ?? "p.created_at DESC";
  params.push(Math.min(Number(limit) || 12, 50));

  const { rows } = await query(
    `SELECT p.* FROM products p WHERE ${clauses.join(" AND ")} ORDER BY ${orderBy} LIMIT $${params.length}`,
    params
  );
  return rows;
}

// Resolve sections with products — storefront endpoint
// GET /api/sections/resolved?scope=home
r.get(
  "/resolved",
  asyncHandler(async (req, res) => {
    const scope = req.query.scope || "home";
    const { rows: sections } = await query(
      "SELECT * FROM sections WHERE scope = $1 AND is_active = true ORDER BY position",
      [scope]
    );

    const resolved = await Promise.all(
      sections.map(async (s) => {
        let products;
        if (s.source_type === "manual") {
          const { rows } = await query(
            `SELECT p.* FROM products p
             JOIN section_products sp ON sp.product_id = p.id
             WHERE sp.section_id = $1
             ORDER BY sp.position`,
            [s.id]
          );
          products = rows;
        } else {
          products = await resolveProducts(s.conditions, s.sort_by, s.limit_count);
        }
        return { ...s, products };
      })
    );

    res.json(resolved.filter((s) => s.products.length > 0));
  })
);

// List sections (admin)
r.get(
  "/",
  asyncHandler(async (req, res) => {
    const clauses = [];
    const params = [];
    if (req.query.scope) { params.push(req.query.scope); clauses.push(`scope = $${params.length}`); }
    const where = clauses.length ? `WHERE ${clauses.join(" AND ")}` : "";
    const { rows } = await query(`SELECT * FROM sections ${where} ORDER BY position`, params);
    res.json(rows);
  })
);

r.get(
  "/:id",
  asyncHandler(async (req, res) => {
    const { rows: sRows } = await query("SELECT * FROM sections WHERE id = $1", [req.params.id]);
    if (!sRows[0]) throw new HttpError(404, "Section not found");
    const { rows: pRows } = await query(
      "SELECT section_id, product_id, position FROM section_products WHERE section_id = $1 ORDER BY position",
      [req.params.id]
    );
    res.json({ ...sRows[0], section_products: pRows });
  })
);

r.post(
  "/",
  requireAdmin,
  asyncHandler(async (req, res) => {
    const { product_ids, ...body } = req.body || {};
    const { rows } = await query(
      `INSERT INTO sections
         (scope, title, subtitle, source_type, conditions, match_all, sort_by, limit_count, layout, position, is_active)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING *`,
      [
        body.scope ?? "home", body.title, body.subtitle ?? null,
        body.source_type ?? "dynamic", JSON.stringify(body.conditions ?? {}),
        body.match_all ?? true, body.sort_by ?? "newest",
        body.limit_count ?? 12, body.layout ?? "carousel",
        body.position ?? 0, body.is_active ?? true,
      ]
    );
    const section = rows[0];
    if (Array.isArray(product_ids) && product_ids.length) {
      for (const [i, pid] of product_ids.entries()) {
        await query(
          "INSERT INTO section_products (section_id, product_id, position) VALUES ($1,$2,$3)",
          [section.id, pid, i]
        );
      }
    }
    res.status(201).json(section);
  })
);

r.put(
  "/:id",
  requireAdmin,
  asyncHandler(async (req, res) => {
    const { product_ids, ...body } = req.body || {};
    const allowed = ["scope","title","subtitle","source_type","conditions","match_all",
                     "sort_by","limit_count","layout","position","is_active"];
    const sets = [];
    const params = [];
    for (const key of allowed) {
      if (key in body) {
        const val = key === "conditions" ? JSON.stringify(body[key]) : body[key];
        params.push(val);
        sets.push(`${key} = $${params.length}`);
      }
    }
    if (!sets.length) throw new HttpError(400, "No fields to update");
    params.push(req.params.id);
    const { rows } = await query(
      `UPDATE sections SET ${sets.join(", ")} WHERE id = $${params.length} RETURNING *`,
      params
    );
    if (!rows[0]) throw new HttpError(404, "Section not found");
    if (Array.isArray(product_ids)) {
      await query("DELETE FROM section_products WHERE section_id = $1", [req.params.id]);
      for (const [i, pid] of product_ids.entries()) {
        await query(
          "INSERT INTO section_products (section_id, product_id, position) VALUES ($1,$2,$3)",
          [req.params.id, pid, i]
        );
      }
    }
    res.json(rows[0]);
  })
);

r.post(
  "/reorder",
  requireAdmin,
  asyncHandler(async (req, res) => {
    const items = req.body?.items || [];
    await Promise.all(
      items.map((it) =>
        query("UPDATE sections SET position = $1 WHERE id = $2", [it.position, it.id])
      )
    );
    res.json({ ok: true });
  })
);

r.delete(
  "/:id",
  requireAdmin,
  asyncHandler(async (req, res) => {
    await query("DELETE FROM sections WHERE id = $1", [req.params.id]);
    res.status(204).end();
  })
);

export default r;
