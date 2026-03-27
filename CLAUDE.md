# Booking Website — ViNext + Cloudflare D1

## Stack

- **Framework**: ViNext (Next.js API surface on Vite, Cloudflare Workers target)
- **Runtime**: Cloudflare Workers (local dev via `@cloudflare/vite-plugin` + miniflare)
- **Database**: Cloudflare D1 (serverless SQLite, bound as `BOOKING_DB`)
- **Styling**: Tailwind CSS v4
- **Build**: Vite 8, `@vitejs/plugin-rsc` (React Server Components)
- **Package Manager**: pnpm

## Project Structure

```
app/                        # Next.js App Router (file-based routing)
  layout.tsx                # Root layout (html/head/body)
  page.tsx                  # Homepage — booking form (RSC, reads env)
  globals.css               # Tailwind CSS entry
  components/
    BookingForm.tsx          # Client component — date/time/guest picker
  admin/
    page.tsx                 # Admin dashboard page
    components/
      AdminDashboard.tsx     # Client component — login, booking list, confirm/reject
  api/
    bookings/
      route.ts              # GET (availability) + POST (create booking)
      config/route.ts       # GET (public config: hours, guest limits)
    admin/
      login/route.ts        # POST (login) + GET (auth check)
      bookings/route.ts     # GET (list) + PATCH (confirm/cancel)
      settings/route.ts     # GET + PUT (business settings)
lib/                        # Shared server-side logic
  env.ts                    # getEnv() / getDB() — reads globalThis.__env
  types.ts                  # Booking, BusinessSettings, SlotGroup, etc.
  availability.ts           # Slot generation, conflict checking, booking creation
  settings.ts               # D1-backed business settings CRUD
  auth.ts                   # Password verify, cookie auth from Request headers
  email.ts                  # Admin notification, customer confirmation, status emails
worker/
  index.ts                  # Cloudflare Worker entry — injects env, delegates to vinext
db/
  schema.sql                # D1 schema: bookings + settings tables with defaults
  seed.sql                  # Sample bookings for development
tests/
  setup.ts                  # Mock D1 (better-sqlite3 in-memory) + test env init
  availability.test.ts      # Slot generation, conflict detection, booking creation
  settings.test.ts          # Settings CRUD
  auth.test.ts              # Password, cookie, request authentication
```

## Key Commands

- `pnpm dev` — Start ViNext dev server (local Cloudflare Workers via miniflare)
- `pnpm start` — Build + preview production locally
- `pnpm build` — Production build
- `pnpm deploy` — Deploy to Cloudflare Workers
- `pnpm test` — Run vitest tests
- `pnpm db:migrate` — Run D1 schema migration (local)
- `pnpm db:migrate:remote` — Run D1 schema migration (production)
- `pnpm db:seed` — Seed sample data (local)

### PM2 (via ecosystem.config.cjs)

- `pm2 start ecosystem.config.cjs --only dev` — Dev server via PM2
- `pm2 start ecosystem.config.cjs --only prod` — Build + production preview via PM2
- `pnpm stop` / `pnpm delete` / `pnpm logs` — PM2 lifecycle shortcuts

## Architecture

### Request Flow

1. `worker/index.ts` receives the request, stores `env` (D1 binding + config vars) on `globalThis.__env`
2. Delegates to `vinext/server/app-router-entry` which handles routing
3. Page routes render RSC (server components can read env directly)
4. API routes (`app/api/`) handle booking logic, auth, admin CRUD

### D1 Access Pattern

All D1 access goes through `lib/env.ts`:
```ts
import { getDB } from "@/lib/env";
const db = getDB();
const result = await db.prepare("SELECT ...").bind(...).all();
```

There is no ORM. Raw D1 prepared statements everywhere. The D1 API is async — all queries return Promises.

### Auth

Cookie-based admin auth. Uses raw `Request.headers.get("cookie")` — not `next/headers` cookies() API (incompatible with Workers API routes).

- `lib/auth.ts` — `verifyPassword()`, `makeAuthCookieHeader()`, `isAuthenticatedFromRequest(request)`
- Login POST returns `{ok: true/false}` with 200 status (Cloudflare vite-plugin dev mode crashes on POST + non-200)
- Admin routes check `isAuthenticatedFromRequest(request)` and return 401 JSON on failure

### Availability Logic

`lib/availability.ts`:
- Reads business hours from `settings` table (configurable per day-of-week)
- Supports split windows (e.g. lunch 12-14:30 + dinner 18-22)
- Generates slots at `slot_interval_minutes` intervals within each window
- Excludes slots where `start_time` is already booked (non-cancelled)
- `createBookingIfAvailable()` checks for conflict then inserts atomically

### Email

`lib/email.ts` — fetch-based (no nodemailer, since Workers has no Node.js net). Configure `SMTP_HOST` + `SMTP_PASS` in `wrangler.jsonc` vars to point to a transactional email API (Resend, Mailgun, etc.).

i18n: Emails support `en`/`fr` based on booking `locale` field.

### Settings

`lib/settings.ts` — key-value pairs in the `settings` D1 table. JSON values (hours, booking_types) are serialized/deserialized automatically. Editable via `PUT /api/admin/settings`.

## Configuration

All business config lives in `wrangler.jsonc` vars (deployed as Worker env vars):

| Variable | Purpose |
|---|---|
| `BUSINESS_NAME` | Displayed on homepage + emails |
| `BUSINESS_EMAIL` | Admin notification recipient |
| `BUSINESS_PHONE` | Contact phone (footer + emails) |
| `BUSINESS_ADDRESS` | Physical address (footer + emails) |
| `BUSINESS_TIMEZONE` | Business timezone |
| `ADMIN_PASSWORD` | Admin panel password |
| `SMTP_HOST` | Email API host (empty = emails disabled) |
| `SMTP_PASS` | Email API key/password |
| `FROM_EMAIL` | Sender address |

Business hours, guest limits, slot duration, and booking types are stored in D1 `settings` table and editable at runtime via the admin panel.

## D1 Schema

**bookings**: id, date, start_time, duration, guests, booking_type, name, email, phone, notes, status (`pending`/`confirmed`/`cancelled`), locale, created_at, updated_at

**settings**: key-value store. Defaults seeded by `schema.sql`:
- `min_guests` (1), `max_guests` (20)
- `slot_duration_minutes` (60), `slot_interval_minutes` (30)
- `hours` (JSON: Mon-Fri 09:00-17:00)
- `booking_types` (JSON: `["standard"]`)
- `require_approval` (true)

## Conventions

- **No ORM** — raw D1 prepared statements
- **No `next/headers`** in API routes — use raw Request/Response (Workers compat)
- **`@/` alias** resolves to project root (configured in tsconfig.json + vitest.config.ts)
- **i18n**: Auto-detected from browser `navigator.language`. Booking form + emails support `en`/`fr`
- **Server components** (`app/page.tsx`, `app/admin/page.tsx`) can read env directly via `getEnv()`
- **Client components** (`"use client"`) fetch data from API routes
