import { Router } from "express";
import multer from "multer";
import { parse } from "csv-parse/sync";
import { stringify } from "csv-stringify/sync";
import { query } from "../lib/db.js";
import { requireAdmin } from "../middleware/auth.js";
import { asyncHandler, slugify, HttpError } from "../lib/util.js";

const r = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });

const bool = (v) => ["1", "true", "yes", "y"].includes(String(v).toLowerCase().trim());
const num  = (v) => (v === "" || v == null ? null : Number(v));
const list = (v) => (v ? String(v).split(/[|,]/).map((s) => s.trim()).filter(Boolean) : []);

// ---------------------------------------------------------------------------
// EXPORT products
// ---------------------------------------------------------------------------
r.get(
  "/products/export",
  requireAdmin,
  asyncHandler(async (_req, res) => {
    const { rows } = await query(
      `SELECT p.*, c.slug AS category_slug
       FROM products p
       LEFT JOIN categories c ON p.category_id = c.id
       ORDER BY p.created_at DESC`
    );

    const csvRows = rows.map((p) => ({
      name:          p.name,
      slug:          p.slug,
      sku:           p.sku ?? "",
      category_slug: p.category_slug ?? "",
      price:         p.price,
      sale_price:    p.sale_price ?? "",
      unit_label:    p.unit_label ?? "",
      stock:         p.stock,
      short_desc:    p.short_desc ?? "",
      description:   p.description ?? "",
      image_url:     p.image_url ?? "",
      gallery:       (Array.isArray(p.gallery) ? p.gallery : []).join("|"),
      tags:          (Array.isArray(p.tags) ? p.tags : []).join("|"),
      is_active:     p.is_active,
      is_featured:   p.is_featured,
    }));

    const csv = stringify(csvRows, { header: true });
    res.setHeader("Content-Type", "text/csv");
    res.setHeader("Content-Disposition", "attachment; filename=products.csv");
    res.send(csv);
  })
);

// ---------------------------------------------------------------------------
// IMPORT products (upsert by slug)
// ---------------------------------------------------------------------------
r.post(
  "/products/import",
  requireAdmin,
  upload.single("file"),
  asyncHandler(async (req, res) => {
    if (!req.file) throw new HttpError(400, "No CSV uploaded (field name: file)");
    const records = parse(req.file.buffer, { columns: true, skip_empty_lines: true, trim: true });

    const { rows: cats } = await query("SELECT id, slug FROM categories");
    const catBySlug = new Map(cats.map((c) => [c.slug, c.id]));

    const results = { created: 0, updated: 0, skipped: 0, errors: [] };

    for (const [i, rec] of records.entries()) {
      try {
        if (!rec.name) { results.skipped++; continue; }
        const slug = rec.slug || slugify(rec.name);
        const payload = {
          name:        rec.name,
          slug,
          sku:         rec.sku || null,
          category_id: rec.category_slug ? catBySlug.get(rec.category_slug) ?? null : null,
          price:       num(rec.price) ?? 0,
          sale_price:  num(rec.sale_price),
          unit_label:  rec.unit_label || null,
          stock:       num(rec.stock) ?? 0,
          short_desc:  rec.short_desc || null,
          description: rec.description || null,
          image_url:   rec.image_url || null,
          gallery:     list(rec.gallery),
          tags:        list(rec.tags),
          is_active:   rec.is_active  ? bool(rec.is_active)  : true,
          is_featured: rec.is_featured ? bool(rec.is_featured) : false,
        };

        const { rows: existing } = await query(
          "SELECT id FROM products WHERE slug = $1",
          [slug]
        );

        if (existing[0]) {
          await query(
            `UPDATE products SET name=$1, sku=$2, category_id=$3, price=$4, sale_price=$5,
             unit_label=$6, stock=$7, short_desc=$8, description=$9, image_url=$10,
             gallery=$11, tags=$12, is_active=$13, is_featured=$14
             WHERE id=$15`,
            [
              payload.name, payload.sku, payload.category_id, payload.price, payload.sale_price,
              payload.unit_label, payload.stock, payload.short_desc, payload.description,
              payload.image_url, JSON.stringify(payload.gallery), payload.tags,
              payload.is_active, payload.is_featured, existing[0].id,
            ]
          );
          results.updated++;
        } else {
          await query(
            `INSERT INTO products
               (name, slug, sku, category_id, price, sale_price, unit_label, stock,
                short_desc, description, image_url, gallery, tags, is_active, is_featured)
             VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)`,
            [
              payload.name, payload.slug, payload.sku, payload.category_id,
              payload.price, payload.sale_price, payload.unit_label, payload.stock,
              payload.short_desc, payload.description, payload.image_url,
              JSON.stringify(payload.gallery), payload.tags, payload.is_active, payload.is_featured,
            ]
          );
          results.created++;
        }
      } catch (e) {
        results.errors.push({ row: i + 2, message: e.message });
      }
    }
    res.json(results);
  })
);

// ---------------------------------------------------------------------------
// EXPORT categories
// ---------------------------------------------------------------------------
r.get(
  "/categories/export",
  requireAdmin,
  asyncHandler(async (_req, res) => {
    const { rows } = await query("SELECT * FROM categories ORDER BY position");
    const byId = new Map(rows.map((c) => [c.id, c.slug]));
    const csvRows = rows.map((c) => ({
      name:        c.name,
      slug:        c.slug,
      parent_slug: c.parent_id ? byId.get(c.parent_id) ?? "" : "",
      icon_bg:     c.icon_bg ?? "",
      image_url:   c.image_url ?? "",
      position:    c.position,
      is_active:   c.is_active,
    }));
    const csv = stringify(csvRows, { header: true });
    res.setHeader("Content-Type", "text/csv");
    res.setHeader("Content-Disposition", "attachment; filename=categories.csv");
    res.send(csv);
  })
);

// ---------------------------------------------------------------------------
// IMPORT categories (two-pass for parent resolution)
// ---------------------------------------------------------------------------
r.post(
  "/categories/import",
  requireAdmin,
  upload.single("file"),
  asyncHandler(async (req, res) => {
    if (!req.file) throw new HttpError(400, "No CSV uploaded (field name: file)");
    const records = parse(req.file.buffer, { columns: true, skip_empty_lines: true, trim: true });
    const results = { created: 0, updated: 0, skipped: 0, errors: [] };

    // Pass 1: upsert without parent
    for (const rec of records) {
      if (!rec.name) { results.skipped++; continue; }
      const slug = rec.slug || slugify(rec.name);
      const payload = {
        name:      rec.name,
        slug,
        icon_bg:   rec.icon_bg || null,
        image_url: rec.image_url || null,
        position:  num(rec.position) ?? 0,
        is_active: rec.is_active ? bool(rec.is_active) : true,
      };
      const { rows: existing } = await query(
        "SELECT id FROM categories WHERE slug = $1", [slug]
      );
      if (existing[0]) {
        await query(
          "UPDATE categories SET name=$1, icon_bg=$2, image_url=$3, position=$4, is_active=$5 WHERE id=$6",
          [payload.name, payload.icon_bg, payload.image_url, payload.position, payload.is_active, existing[0].id]
        );
        results.updated++;
      } else {
        await query(
          "INSERT INTO categories (name, slug, icon_bg, image_url, position, is_active) VALUES ($1,$2,$3,$4,$5,$6)",
          [payload.name, payload.slug, payload.icon_bg, payload.image_url, payload.position, payload.is_active]
        );
        results.created++;
      }
    }

    // Pass 2: resolve parent_slug → parent_id
    const { rows: all } = await query("SELECT id, slug FROM categories");
    const idBySlug = new Map(all.map((c) => [c.slug, c.id]));
    for (const rec of records) {
      if (rec.parent_slug) {
        const slug = rec.slug || slugify(rec.name);
        await query(
          "UPDATE categories SET parent_id = $1 WHERE slug = $2",
          [idBySlug.get(rec.parent_slug) ?? null, slug]
        );
      }
    }

    res.json(results);
  })
);

export default r;
