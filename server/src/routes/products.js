import { Router } from "express";
import { query } from "../lib/db.js";
import { requireAdmin } from "../middleware/auth.js";
import { asyncHandler, slugify, HttpError } from "../lib/util.js";

const r = Router();

// Full-text + trigram search — must be before /:id
r.get(
  "/search",
  asyncHandler(async (req, res) => {
    const { q = "", cat, limit = "24" } = req.query;
    const lim = Math.min(Number(limit) || 24, 100);
    const { rows } = await query("SELECT * FROM search_products($1, $2, $3)", [
      q,
      cat || null,
      lim,
    ]);
    res.json(rows);
  })
);

// By slug — must be before /:id
r.get(
  "/slug/:slug",
  asyncHandler(async (req, res) => {
    const { rows: pRows } = await query(
      "SELECT * FROM products WHERE slug = $1 AND is_active = true",
      [req.params.slug]
    );
    if (!pRows[0]) throw new HttpError(404, "Product not found");
    const { rows: vRows } = await query(
      "SELECT * FROM product_variants WHERE product_id = $1 ORDER BY position",
      [pRows[0].id]
    );
    res.json({ ...pRows[0], product_variants: vRows });
  })
);

r.get(
  "/",
  asyncHandler(async (req, res) => {
    const {
      category_id,
      q,
      on_sale,
      active,
      sort = "created_at",
      order = "desc",
      page = "1",
      limit = "24",
    } = req.query;

    const lim = Math.min(Number(limit) || 24, 100);
    const offset = (Math.max(Number(page) || 1, 1) - 1) * lim;

    const SORTABLE = ["created_at","price","sales_count","view_count","rating","name"];
    const sortCol = SORTABLE.includes(sort) ? sort : "created_at";
    const sortDir = order === "asc" ? "ASC" : "DESC";

    const clauses = [];
    const params = [];

    if (category_id) { params.push(category_id); clauses.push(`category_id = $${params.length}`); }
    if (active === "true") clauses.push("is_active = true");
    if (active === "false") clauses.push("is_active = false");
    if (on_sale === "true") clauses.push("sale_price IS NOT NULL AND sale_price < price");
    if (req.query.featured === "true") clauses.push("is_featured = true");
    if (req.query.in_stock === "true") clauses.push("stock > 0");
    if (q) { params.push(`%${q}%`); clauses.push(`name ILIKE $${params.length}`); }

    const where = clauses.length ? `WHERE ${clauses.join(" AND ")}` : "";

    const countRes = await query(`SELECT COUNT(*) FROM products ${where}`, params);
    const count = Number(countRes.rows[0].count);

    params.push(lim);
    params.push(offset);
    const { rows: data } = await query(
      `SELECT * FROM products ${where} ORDER BY ${sortCol} ${sortDir} LIMIT $${params.length - 1} OFFSET $${params.length}`,
      params
    );

    res.json({ data, count, page: Number(page), limit: lim });
  })
);

r.get(
  "/:id",
  asyncHandler(async (req, res) => {
    const { rows: pRows } = await query("SELECT * FROM products WHERE id = $1", [req.params.id]);
    if (!pRows[0]) throw new HttpError(404, "Product not found");
    const { rows: vRows } = await query(
      "SELECT * FROM product_variants WHERE product_id = $1 ORDER BY position",
      [pRows[0].id]
    );
    res.json({ ...pRows[0], product_variants: vRows });
  })
);

function productPayload(body) {
  return {
    name: body.name,
    slug: body.slug || slugify(body.name),
    sku: body.sku ?? null,
    category_id: body.category_id ?? null,
    description: body.description ?? null,
    short_desc: body.short_desc ?? null,
    image_url: body.image_url ?? null,
    gallery: Array.isArray(body.gallery) ? body.gallery : [],
    price: Number(body.price ?? 0),
    sale_price: body.sale_price != null && body.sale_price !== "" ? Number(body.sale_price) : null,
    cost_price: body.cost_price != null && body.cost_price !== "" ? Number(body.cost_price) : null,
    unit_label: body.unit_label ?? null,
    stock: Number(body.stock ?? 0),
    track_stock: body.track_stock ?? true,
    is_active: body.is_active ?? true,
    is_featured: body.is_featured ?? false,
    tags: Array.isArray(body.tags) ? body.tags : [],
    attributes: body.attributes ?? {},
    meta_title: body.meta_title ?? null,
    meta_description: body.meta_description ?? null,
  };
}

async function upsertVariants(productId, variants) {
  await query("DELETE FROM product_variants WHERE product_id = $1", [productId]);
  if (!variants.length) return;
  for (const [i, v] of variants.entries()) {
    await query(
      `INSERT INTO product_variants
         (product_id, name, sku, options, price, sale_price, stock, image_url, position, is_active)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
      [
        productId,
        v.name,
        v.sku ?? null,
        v.options ?? {},
        Number(v.price ?? 0),
        v.sale_price != null && v.sale_price !== "" ? Number(v.sale_price) : null,
        Number(v.stock ?? 0),
        v.image_url ?? null,
        v.position ?? i,
        v.is_active ?? true,
      ]
    );
  }
}

r.post(
  "/",
  requireAdmin,
  asyncHandler(async (req, res) => {
    const body = req.body || {};
    if (!body.name) throw new HttpError(400, "name is required");
    const { variants, ...rest } = body;
    const p = productPayload(rest);
    const { rows } = await query(
      `INSERT INTO products
         (name, slug, sku, category_id, description, short_desc, image_url, gallery,
          price, sale_price, cost_price, unit_label, stock, track_stock, is_active, is_featured,
          tags, attributes, meta_title, meta_description)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20)
       RETURNING *`,
      [
        p.name, p.slug, p.sku, p.category_id, p.description, p.short_desc, p.image_url,
        JSON.stringify(p.gallery), p.price, p.sale_price, p.cost_price, p.unit_label,
        p.stock, p.track_stock, p.is_active, p.is_featured,
        p.tags, JSON.stringify(p.attributes), p.meta_title, p.meta_description,
      ]
    );
    if (Array.isArray(variants) && variants.length) {
      await upsertVariants(rows[0].id, variants);
    }
    res.status(201).json(rows[0]);
  })
);

r.put(
  "/:id",
  requireAdmin,
  asyncHandler(async (req, res) => {
    const { variants, ...rest } = req.body || {};
    const p = productPayload(rest);
    const { rows } = await query(
      `UPDATE products SET
         name=$1, slug=$2, sku=$3, category_id=$4, description=$5, short_desc=$6,
         image_url=$7, gallery=$8, price=$9, sale_price=$10, cost_price=$11,
         unit_label=$12, stock=$13, track_stock=$14, is_active=$15, is_featured=$16,
         tags=$17, attributes=$18, meta_title=$19, meta_description=$20
       WHERE id=$21 RETURNING *`,
      [
        p.name, p.slug, p.sku, p.category_id, p.description, p.short_desc, p.image_url,
        JSON.stringify(p.gallery), p.price, p.sale_price, p.cost_price, p.unit_label,
        p.stock, p.track_stock, p.is_active, p.is_featured,
        p.tags, JSON.stringify(p.attributes), p.meta_title, p.meta_description,
        req.params.id,
      ]
    );
    if (!rows[0]) throw new HttpError(404, "Product not found");
    if (Array.isArray(variants)) {
      await upsertVariants(req.params.id, variants);
    }
    res.json(rows[0]);
  })
);

r.delete(
  "/:id",
  requireAdmin,
  asyncHandler(async (req, res) => {
    await query("DELETE FROM products WHERE id = $1", [req.params.id]);
    res.status(204).end();
  })
);

export default r;
