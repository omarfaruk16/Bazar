# FreshCart — Full-Stack Grocery E-Commerce Platform

A modern, mobile-first grocery/quick-commerce platform (storefront + admin panel) built to match the FreshCart design.

## Stack

| Layer      | Tech                                                        |
| ---------- | ---------------------------------------------------------- |
| Frontend   | Next.js 15 (App Router, RSC), TypeScript, Tailwind CSS      |
| Backend    | Node.js + Express (REST API, business logic, CSV, uploads)  |
| Database   | PostgreSQL (via Supabase)                                   |
| Auth       | Supabase Auth (customers + admin roles)                     |
| Images     | Cloudinary                                                  |

## Monorepo layout

```
Bazar/
├─ web/         # Next.js — storefront + admin UI (SEO, SSR, fast)
├─ server/      # Express API — categories, products, sections engine,
│               #   coupons, CSV import/export, Cloudinary uploads
├─ db/          # PostgreSQL schema + seed data
└─ README.md
```

## Core features

1. Categories & nested sub-categories (name, image) — full CRUD
2. Products with gallery, variants/variable prices, quantities, options — full CRUD
3. CSV import/export for products & categories (admin)
4. Hero banner carousel with offers — CRUD from admin
5. Dynamic home sections with ordered, condition-based product feeds
   (newest, price asc/desc, best-selling, on-sale, by category, …)
6. Coupons & offers (global / per-category / per-product) with rich conditions
7. Category pages with condition-based sections + local search; global search
8. SEO-friendly, high-performance, responsive (mobile → tablet → desktop)

## Getting started

See `db/README.md`, `server/README.md`, and `web/README.md`.

### Quick start

```bash
# 1. Database — run db/schema.sql then db/seed.sql on your Supabase Postgres
# 2. Backend
cd server && npm install && npm run dev      # http://localhost:4000
# 3. Frontend
cd web && npm install && npm run dev          # http://localhost:3000
```

## Design tokens

- Background: `#F3EFE7` (warm cream)
- Primary: `#2F9E5B` (green)  ·  Primary-dark ink: `#1E2A22`
- Accent: `#FF7A45` (orange — discount badges)
- Muted text: `#8A9188`
- Font: **DM Sans**
- Currency: BDT `৳`
