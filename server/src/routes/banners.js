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
    const { rows } = await query(`SELECT * FROM banners ${where} ORDER BY position`, []);
    res.json(rows);
  })
);

r.post(
  "/",
  requireAdmin,
  asyncHandler(async (req, res) => {
    const b = req.body || {};
    const { rows } = await query(
      `INSERT INTO banners
         (title, subtitle, caption, image_url, bg_color, text_color, link_type, link_value, position, is_active, starts_at, ends_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
       RETURNING *`,
      [
        b.title ?? null, b.subtitle ?? null, b.caption ?? null, b.image_url ?? null,
        b.bg_color ?? "#2F9E5B", b.text_color ?? "#FFFFFF",
        b.link_type ?? null, b.link_value ?? null,
        b.position ?? 0, b.is_active ?? true,
        b.starts_at ?? null, b.ends_at ?? null,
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
    const allowed = ["title","subtitle","caption","image_url","bg_color","text_color",
                     "link_type","link_value","position","is_active","starts_at","ends_at"];
    const sets = [];
    const params = [];
    for (const key of allowed) {
      if (key in b) { params.push(b[key]); sets.push(`${key} = $${params.length}`); }
    }
    if (!sets.length) throw new HttpError(400, "No fields to update");
    params.push(req.params.id);
    const { rows } = await query(
      `UPDATE banners SET ${sets.join(", ")} WHERE id = $${params.length} RETURNING *`,
      params
    );
    if (!rows[0]) throw new HttpError(404, "Banner not found");
    res.json(rows[0]);
  })
);

r.delete(
  "/:id",
  requireAdmin,
  asyncHandler(async (req, res) => {
    await query("DELETE FROM banners WHERE id = $1", [req.params.id]);
    res.status(204).end();
  })
);

export default r;
