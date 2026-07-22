# FreshCart Web (Next.js)

Storefront + admin panel. App Router, RSC, Tailwind, mobile-first and fully
responsive (mobile → tablet → desktop).

## Setup

```bash
cd web
npm install
npm run dev        # http://localhost:3000
```

`.env.local` (already created):

| Var                                   | Notes                                             |
| ------------------------------------- | ------------------------------------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`            | Project URL                                       |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`| Publishable key (public, read-only via RLS)       |
| `BACKEND_URL`                         | Express API base (`http://localhost:4000`)        |
| `ADMIN_API_TOKEN`                     | Server-only; injected by the admin proxy          |
| `ADMIN_PASSWORD`                      | Password for `/admin` sign-in (default `admin123`) |

> **Demo mode:** if Supabase isn't migrated yet, the storefront automatically
> falls back to a local demo catalogue (`lib/demo.ts`) so everything is
> browsable immediately. Real data always takes priority.

## Structure

```
app/
  (store)/        storefront route group (own nav chrome)
    page.tsx      home — hero carousel, categories, dynamic sections
    category/[slug], product/[slug], search, categories, cart, offers, …
  admin/          auth-gated admin panel (sidebar + CRUD)
  api/admin/      login + token-injecting proxy to the Express API
components/        UI (ProductCard, HeroCarousel, BottomNav, admin/*, …)
lib/              data (sections engine), demo fallback, coupons, format
utils/supabase/   SSR/client/middleware helpers
```

## Admin panel — `/admin`

Sign in with `ADMIN_PASSWORD`. Manage categories (nested), products
(variants, gallery, image upload), banners, home sections (visual condition
builder), coupons, and orders. CSV import/export for products & categories.

The browser never sees the admin/service tokens: the admin UI calls
`/api/admin/*`, a server route that checks the session cookie and injects the
bearer token before forwarding to Express.

## Performance & SEO

- Server components + ISR for catalogue pages; ~102–115 kB First Load JS.
- Per-page metadata, Open Graph, product JSON-LD, `sitemap.xml`, `robots.txt`.
- `next/image` optimization (Cloudinary/Unsplash/Supabase remote patterns).
