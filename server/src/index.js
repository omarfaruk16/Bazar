import "dotenv/config";
import express from "express";
import cors from "cors";

import { hasDb } from "./lib/db.js";
import categories from "./routes/categories.js";
import products from "./routes/products.js";
import banners from "./routes/banners.js";
import sections from "./routes/sections.js";
import coupons from "./routes/coupons.js";
import uploads from "./routes/uploads.js";
import csv from "./routes/csv.js";
import orders from "./routes/orders.js";
import account from "./routes/account.js";
import referrals from "./routes/referrals.js";

const app = express();
app.use(
  cors({
    origin: process.env.CORS_ORIGIN?.split(",") ?? "*",
  })
);
app.use(express.json({ limit: "2mb" }));

app.get("/api/health", (_req, res) =>
  res.json({ ok: true, db: hasDb, ts: new Date().toISOString() })
);

app.use("/api/categories", categories);
app.use("/api/products", products);
app.use("/api/banners", banners);
app.use("/api/sections", sections);
app.use("/api/coupons", coupons);
app.use("/api/uploads", uploads);
app.use("/api/csv", csv);
app.use("/api/orders", orders);
app.use("/api/account", account);
app.use("/api/referrals", referrals);

// 404
app.use((req, res) => res.status(404).json({ error: "Not found", path: req.path }));

// Error handler
// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  const status = err.status || 500;
  if (status >= 500) console.error(err);
  res.status(status).json({ error: err.message || "Server error" });
});

const port = process.env.PORT || 4000;
app.listen(port, () => {
  console.log(`\n  FreshCart API → http://localhost:${port}`);
  console.log(`  Health        → http://localhost:${port}/api/health`);
  if (!hasDb)
    console.log("  ⚠  DATABASE_URL missing — set it in server/.env\n");
});
