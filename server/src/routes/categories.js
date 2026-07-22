import { Router } from "express";
import { query } from "../lib/db.js";
import { requireAdmin } from "../middleware/auth.js";
import { asyncHandler, slugify, HttpError } from "../lib/util.js";

const r = Router();

r.get(
  "/",
  asyncHandler(async (req, res) => {
    const clauses = [];
    const params = [];

    if (req.query.parent === "null") {
      clauses.push("parent_id IS NULL");
    } else if (req.query.parent) {
      params.push(req.query.parent);
      clauses.push(`parent_id = $${params.length}`);
    }
    if (req.query.active === "true") clauses.push("is_active = true");
    if (req.query.active === "false") clauses.push("is_active = false");

    const where = clauses.length ? `WHERE ${clauses.join(" AND ")}` : "";
    const { rows } = await query(`SELECT * FROM categories ${where} ORDER BY position`, params);
    res.json(rows);
  })
);

// By slug — must be before /:id
r.get(
  "/slug/:slug",
  asyncHandler(async (req, res) => {
    const { rows } = await query("SELECT * FROM categories WHERE slug = $1", [req.params.slug]);
    if (!rows[0]) throw new HttpError(404, "Category not found");
    res.json(rows[0]);
  })
);

r.get(
  "/:id",
  asyncHandler(async (req, res) => {
    const { rows } = await query("SELECT * FROM categories WHERE id = $1", [req.params.id]);
    if (!rows[0]) throw new HttpError(404, "Category not found");
    res.json(rows[0]);
  })
);

r.post(
  "/",
  requireAdmin,
  asyncHandler(async (req, res) => {
    const body = req.body || {};
    if (!body.name) throw new HttpError(400, "name is required");
    const slug = body.slug || slugify(body.name);
    const { rows } = await query(
      `INSERT INTO categories
         (name, slug, parent_id, description, image_url, icon_bg, position, is_active, meta_title, meta_description)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
       RETURNING *`,
      [
        body.name,
        slug,
        body.parent_id || null,
        body.description ?? null,
        body.image_url ?? null,
        body.icon_bg ?? null,
        body.position ?? 0,
        body.is_active ?? true,
        body.meta_title ?? null,
        body.meta_description ?? null,
      ]
    );
    res.status(201).json(rows[0]);
  })
);

r.put(
  "/:id",
  requireAdmin,
  asyncHandler(async (req, res) => {
    const body = req.body || {};
    const allowed = [
      "name","slug","parent_id","description","image_url","icon_bg",
      "position","is_active","meta_title","meta_description",
    ];
    const sets = [];
    const params = [];
    for (const key of allowed) {
      if (key in body) {
        params.push(body[key]);
        sets.push(`${key} = $${params.length}`);
      }
    }
    if (!sets.length) throw new HttpError(400, "No fields to update");
    params.push(req.params.id);
    const { rows } = await query(
      `UPDATE categories SET ${sets.join(", ")} WHERE id = $${params.length} RETURNING *`,
      params
    );
    if (!rows[0]) throw new HttpError(404, "Category not found");
    res.json(rows[0]);
  })
);

r.delete(
  "/:id",
  requireAdmin,
  asyncHandler(async (req, res) => {
    await query("DELETE FROM categories WHERE id = $1", [req.params.id]);
    res.status(204).end();
  })
);

export default r;
