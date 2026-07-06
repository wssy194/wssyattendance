# Backend — Precious School Complex Attendance API

Node.js + Express + TypeScript REST API backed by PostgreSQL (Supabase).

## 1. Prerequisites

- Node.js 18+
- A Supabase project (free tier is fine to start)
- (Optional for now, needed for full sign-in/out flow) A Tally Forms account

## 2. Setup

```bash
cd backend
npm install
cp ../.env.example .env
# then edit .env with your real Supabase/JWT/SMTP values
```

## 3. Supabase setup

1. **Database**: In your Supabase project, copy the connection string
   (Project Settings → Database → Connection string → URI) into
   `DATABASE_URL`.
2. **Storage buckets**: Create two **public** buckets in Supabase Storage:
   - `qr-codes` — generated QR code PNGs
   - `staff-photos` — employee photos
3. **Keys**: Project Settings → API → copy `anon` key into
   `SUPABASE_ANON_KEY` and the `service_role` key into
   `SUPABASE_SERVICE_ROLE_KEY` (service role is used server-side only, for
   Storage uploads — never expose it to the frontend).

## 4. Run migrations and seed data

```bash
npm run migrate   # creates all tables, enums, triggers
npm run seed       # seeds roles, sample departments, and a default admin
```

The seeder prints the default administrator's email/password to the
console the first time it runs (or set `SEED_ADMIN_EMAIL` /
`SEED_ADMIN_PASSWORD` / `SEED_ADMIN_NAME` env vars before seeding to
choose your own). **Log in and change this password immediately** via
`POST /api/auth/change-password`.

## 5. Run the API

```bash
npm run dev     # ts-node/tsx with hot reload, http://localhost:4000
npm run build   # compiles to dist/
npm start       # runs the compiled build (production)
```

`GET /api/health` should return `{ "status": "ok" }` once it's running.

## 6. Connecting Tally Forms

1. Build your attendance form in Tally with fields for: **Staff ID / QR
   Code** (hidden field, pre-filled from the QR code's URL query string —
   Tally supports this via "Hidden fields" pulling from the URL),
   **Signature** (Tally's signature field type), and (optionally)
   **Latitude** / **Longitude** (hidden fields populated by a small script
   embedded in the form, or omitted if you don't need geolocation).
2. In Tally, go to your form's **Integrations → Webhooks**, add a webhook
   pointing at:
   ```
   https://<your-backend-domain>/api/webhook/tally
   ```
3. Set the webhook's signing secret to the same value as
   `TALLY_WEBHOOK_SECRET` in your `.env`. This is required — the backend
   rejects any webhook call whose `tally-signature` header doesn't match.
4. Generate each staff member's QR code from the admin dashboard (Staff →
   [employee] → "Print ID Card" / "Regenerate QR Code"). The QR encodes a
   URL like `https://<frontend-domain>/attendance?staff=<token>`, which the
   attendance form reads into its hidden "Staff ID" field.

## 7. Project structure

See the root `README.md` for the full directory layout and the
architectural rationale (Repository Pattern, Service Layer, thin
controllers).

## 8. What's included in this delivery vs. what's next

**Included now:**
- Full PostgreSQL schema (migrations) + seeders
- Complete REST API: auth (JWT + RBAC), staff CRUD + QR/photo, attendance
  (webhook-driven sign-in/out + manual entry/admin listing), dashboard
  summary, all 8 report types with JSON/CSV/Excel/PDF export, settings +
  departments, audit log
- Security: bcrypt, JWT, RBAC, Helmet, CORS allow-list, rate limiting on
  auth + webhook, Zod validation on every input, parameterized SQL
  throughout (no string-built queries), webhook HMAC signature
  verification
- Scheduled daily/weekly/monthly report emails (node-cron)

**Coming in the next delivery:**
- React + TypeScript + Vite frontend (dashboard, staff management, ID
  card designer, reports UI)

**Coming in the hardening pass:**
- Unit/integration/API test suites
- Dockerfile + docker-compose.yml
- Full deployment guide (Vercel + Railway/Render + Supabase)
