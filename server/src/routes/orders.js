import { Router } from "express";
import { query, pool } from "../lib/db.js";
import { requireAdmin } from "../middleware/auth.js";
import { asyncHandler, HttpError } from "../lib/util.js";
import { creditReferralCommission } from "../lib/referral.js";

const r = Router();

r.post(
  "/",
  asyncHandler(async (req, res) => {
    const {
      items = [],
      coupon_code,
      discount = 0,
      delivery_fee = 0,
      address,
      phone,
      note,
      user_id,
    } = req.body || {};
    if (!items.length) throw new HttpError(400, "Cart is empty");

    // Buyer identity comes from the body or the x-user-id header (dev stub).
    const buyerId = user_id ?? (typeof req.headers["x-user-id"] === "string" ? req.headers["x-user-id"] : null);

    const subtotal = items.reduce((s, it) => s + Number(it.unit_price) * Number(it.quantity), 0);
    const total = Math.max(0, subtotal - Number(discount)) + Number(delivery_fee);

    const client = await pool.connect();
    try {
      await client.query("BEGIN");

      const { rows: orderRows } = await client.query(
        `INSERT INTO orders (user_id, subtotal, discount, delivery_fee, total, coupon_code, address, phone, note)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
        [buyerId, subtotal, discount, delivery_fee, total, coupon_code ?? null,
         address ? JSON.stringify(address) : null, phone ?? null, note ?? null]
      );
      const order = orderRows[0];

      for (const it of items) {
        await client.query(
          `INSERT INTO order_items (order_id, product_id, variant_id, name, unit_price, quantity, line_total)
           VALUES ($1,$2,$3,$4,$5,$6,$7)`,
          [
            order.id,
            it.product_id ?? null,
            it.variant_id ?? null,
            it.name,
            Number(it.unit_price),
            Number(it.quantity),
            Number(it.unit_price) * Number(it.quantity),
          ]
        );
      }

      if (coupon_code) {
        await client.query(
          "UPDATE coupons SET used_count = used_count + 1 WHERE code = $1",
          [String(coupon_code).toUpperCase()]
        ).catch(() => {});
      }

      // Referral commission for the buyer's referrer (best-effort; never blocks checkout).
      let referral = null;
      try {
        referral = await creditReferralCommission(client, {
          buyerId,
          orderId: order.id,
          subtotal,
        });
      } catch (e) {
        console.error("referral commission skipped:", e.message);
      }

      await client.query("COMMIT");
      res.status(201).json({ ...order, referral });
    } catch (err) {
      await client.query("ROLLBACK");
      throw err;
    } finally {
      client.release();
    }
  })
);

r.get(
  "/",
  requireAdmin,
  asyncHandler(async (req, res) => {
    const clauses = ["1=1"];
    const params = [];
    if (req.query.status) {
      params.push(req.query.status);
      clauses.push(`o.status = $${params.length}::order_status`);
    }
    const where = `WHERE ${clauses.join(" AND ")}`;
    const { rows: orders } = await query(
      `SELECT o.* FROM orders o ${where} ORDER BY placed_at DESC LIMIT 200`,
      params
    );
    const orderIds = orders.map((o) => o.id);
    if (orderIds.length) {
      const { rows: items } = await query(
        "SELECT * FROM order_items WHERE order_id = ANY($1::uuid[])",
        [orderIds]
      );
      const byOrder = new Map();
      for (const item of items) {
        if (!byOrder.has(item.order_id)) byOrder.set(item.order_id, []);
        byOrder.get(item.order_id).push(item);
      }
      for (const order of orders) order.order_items = byOrder.get(order.id) ?? [];
    }
    res.json(orders);
  })
);

r.put(
  "/:id",
  requireAdmin,
  asyncHandler(async (req, res) => {
    const { rows } = await query(
      "UPDATE orders SET status = $1::order_status WHERE id = $2 RETURNING *",
      [req.body.status, req.params.id]
    );
    if (!rows[0]) throw new HttpError(404, "Order not found");
    res.json(rows[0]);
  })
);

export default r;
