# FreshCart — Local Database Setup (Docker)

## Option A — Full Supabase Stack (Recommended)

This gives you Postgres + Auth + Storage + the Supabase Studio UI, identical to the cloud project.

### 1. Install Docker Desktop for Windows

1. Download from **https://www.docker.com/products/docker-desktop/**
2. Run the installer, accept defaults, restart when prompted.
3. Open Docker Desktop and wait until the whale icon in the taskbar shows "Docker Desktop is running".
4. Verify: open a terminal and run `docker --version`

### 2. Install the Supabase CLI

```powershell
npm install -g supabase
```

Or use it via npx without installing globally:

```powershell
npx supabase --version
```

### 3. Start the local Supabase stack

From the project root (`C:\Users\Admin\Desktop\Bazar`):

```powershell
npx supabase start
```

This pulls ~500 MB of Docker images on first run, then starts:
- **API / PostgREST** → http://127.0.0.1:54321
- **Postgres** → postgresql://postgres:postgres@127.0.0.1:54322/postgres
- **Studio** → http://127.0.0.1:54323 (browse/edit data visually)
- **Inbucket (email)** → http://127.0.0.1:54324

The migration in `supabase/migrations/` and the seed in `supabase/seed.sql` are applied automatically.

### 4. Verify

```powershell
npx supabase status
```

You should see something like:

```
API URL: http://127.0.0.1:54321
anon key: eyJ...
service_role key: eyJ...
DB URL: postgresql://postgres:postgres@127.0.0.1:54322/postgres
Studio URL: http://127.0.0.1:54323
```

The anon and service_role keys printed here are the same hard-coded dev keys already in:
- `web/.env.local` → `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- `server/.env` → `SUPABASE_SERVICE_ROLE_KEY`

No `.env` changes needed unless `supabase status` shows different keys.

### 5. Run the app

**Terminal 1 — backend:**
```powershell
cd server
npm install
npm run dev
```

**Terminal 2 — frontend:**
```powershell
cd web
npm install
npm run dev
```

Or from the root with both together (requires `npm install` in root first):
```powershell
npm install          # installs concurrently + cross-env
npm run dev          # starts both on :3000 and :4000
```

Open http://localhost:3000.

### 6. Useful commands

| Command | What it does |
|---------|-------------|
| `npx supabase stop` | Stop all containers (keeps data) |
| `npx supabase stop --no-backup` | Stop and delete volumes |
| `npx supabase db reset` | Drop + re-run migrations + seed |
| `npx supabase start` | Start again |

---

## Option B — Plain PostgreSQL only (docker-compose.yml)

If you only want Postgres without the full Supabase stack:

```powershell
docker compose up -d
```

Then update both `.env` files to point to raw Postgres and swap `@supabase/supabase-js` for a direct pg connection — **this path requires more code changes and is not recommended**.

---

## Switching back to Cloud Supabase

Edit `web/.env.local` and `server/.env` — uncomment the cloud lines and comment the local ones. No code changes needed.
