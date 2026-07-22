# FreshCart API (Node + Express)

Business logic, admin CRUD, Cloudinary uploads, CSV import/export and the
coupon engine. Talks to PostgreSQL via the Supabase **service role** key.

## Setup

```bash
cd server
npm install
cp .env.example .env      # then edit .env
npm run dev               # http://localhost:4000  (node --watch)
```

### Required env (`server/.env`)

| Var                         | Notes                                                        |
| --------------------------- | ----------------------------------------------------------- |
| `SUPABASE_URL`              | Your project URL                                            |
| `SUPABASE_SERVICE_ROLE_KEY` | **Required for writes.** Supabase → Settings → API → `service_role` |
| `ADMIN_API_TOKEN`           | Shared secret; must match the web app's `ADMIN_API_TOKEN`   |
| `CLOUDINARY_URL`            | Provided — image hosting                                    |
| `CORS_ORIGIN`               | `http://localhost:3000`                                     |

Until `SUPABASE_SERVICE_ROLE_KEY` is set the server still boots, but DB calls
return an "Invalid API key" error. `GET /api/health` reports `{ db: false }`.

## Endpoints (all `/api/*`)

| Resource     | Routes                                                            |
| ------------ | ---------------------------------------------------------------- |
| `health`     | `GET`                                                            |
| `categories` | `GET`, `GET/:id`, `POST`, `PUT/:id`, `DELETE/:id`                 |
| `products`   | `GET` (filter/paginate), `GET/:id` (+variants), `POST/PUT/DELETE` |
| `banners`    | CRUD                                                             |
| `sections`   | CRUD + `POST /reorder`                                           |
| `coupons`    | CRUD + **`POST /validate`** (the coupon engine)                  |
| `uploads`    | `POST /image`, `POST /images` → Cloudinary                       |
| `csv`        | `GET .../export`, `POST .../import` for products & categories     |
| `orders`     | `POST` (checkout), `GET` (admin), `PUT/:id` (status)             |

Write/admin routes require `Authorization: Bearer <ADMIN_API_TOKEN>`.
Read routes are public (catalogue).

## CSV format (products import)

Columns: `name, slug, sku, category_slug, price, sale_price, unit_label,
stock, short_desc, description, image_url, gallery, tags, is_active,
is_featured`. `gallery` and `tags` are `|`-separated. Rows upsert by `slug`;
`category_slug` resolves to the matching category.
