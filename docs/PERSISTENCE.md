# Persistence Architecture (`docs/PERSISTENCE.md`)

> **Deployed Worker:** `https://rail-ticket-bangladesh.mehedi-it-solution.workers.dev`  
> **Primary Database:** Cloudflare D1 (`rail_bd_d1`, binding `DB`, UUID `1c714ded-a5d5-4bc6-b230-97e6afadb618`)  
> **Seat Concurrency:** Cloudflare Durable Objects (`CoachSeatDO`, `WaitingRoomDO`)

---

## 1. Store Ownership Matrix

| Domain / Entity | Primary Store | Survives Redeploy? | Survives Isolate Eviction? | Reset Behavior (`POST /api/admin/reset-demo`) |
| :--- | :--- | :--- | :--- | :--- |
| **Seat Locks, Holds & Coach Layouts** | **Durable Object** (`CoachSeatDO` SQLite) | **Yes** | **Yes** | Deterministic baseline + active DO holds |
| **High-Traffic Virtual Queue** | **Durable Object** (`WaitingRoomDO`) | **Yes** | **Yes** | Per-session queue state |
| **Users & Citizen KYC** | **Cloudflare D1** (`users`) | **Yes** | **Yes** | Keeps `user_citizen_01` demo citizen |
| **Bookings & Tickets** | **Cloudflare D1** (`tickets`, `ticket_passengers`) | **Yes** | **Yes** | Reseeds 5 date-relative demo tickets via `db.batch()` |
| **Payments** | **Cloudflare D1** (`payments`) | **Yes** | **Yes** | Cleared & reseeded on `SUPER_ADMIN` reset |
| **Refunds & Wallet Ledger** | **Cloudflare D1** (`wallet_ledger`) | **Yes** | **Yes** | Reseeds `৳638` demo refund |
| **Staff Roster (8 Roles)** | **Cloudflare D1** (`staff_users`) | **Yes** | **Yes** | Seeded from `0001_seed.sql` |
| **Audit Logs** | **Cloudflare D1** (`audit_logs`) | **Yes** | **Yes** | Reseeds 8-role demo audit events |
| **Demo Inbox & Notices** | **Cloudflare D1** (`demo_inbox`, `notices`) | **Yes** | **Yes** | Reseeds demo messages & notices |
| **Settings (Load Management)** | **Cloudflare D1** (`settings`) | **Yes** | **Yes** | Resets `traffic_control` to `NORMAL` (`1200/s`) |
| **Media Metadata & Assets** | **Cloudflare D1** (`media_assets`) + Workers `ASSETS` (`/media/*`) | **Yes** | **Yes** | Uploads/deletes disabled (`501`) when R2 (`TICKETS_BUCKET`) is unbound |
| **Boarded Seats (Inspector)** | **Cloudflare D1** (`boarded_seats`) | **Yes** | **Yes** | Reseeds demo boarded status |
| **Priority 2 Tables** (`counter_shifts`, `standing_tickets`, `inspector_fines`, `co_passengers`, `support_tickets`) | **Cloudflare D1** (`0002_phase6_tables.sql`) | **Yes** | **Yes** | Managed via indexed D1 queries |
| **Auth Session & UI Preferences** | **Browser `localStorage`** (`auth_token`, `user_profile`, `active_role`, `rail_bd_lang`) | **Yes** | **Yes** | Client-side only; token re-issued on role switch/login |

---

## 2. Free-Tier Discipline & Indexes
- **Zero Cron Triggers / Zero Background Polling:** `wrangler.jsonc` defines 0 Cron Triggers. Frontend dashboards use manual **Refresh** buttons + `focus` / `visibilitychange` refetch.
- **Cached Reads:** Static assets (`/*` excluding `/api/*`) bypass the Worker completely (`"run_worker_first": ["/api/*"]`). Read-only endpoints (`/api/stations`, `/api/trains/search`, `/api/media`) emit `Cache-Control: public, max-age=3600`.
- **Batched Writes & Pagination:** Seed/reset and ticket+passenger inserts use `db.batch(...)`. List endpoints enforce `LIMIT` / `OFFSET` pagination.
- **Indexes (`0002_phase6_tables.sql`):**
  - `idx_tickets_user_date` on `tickets(user_id, travel_date, status)`
  - `idx_payments_pnr_status` on `payments(ticket_pnr, status)`
  - `idx_wallet_user_pnr` on `wallet_ledger(user_id, pnr)`
  - `idx_audit_ts_action` on `audit_logs(timestamp, action, actor)`
  - `idx_support_user_status` on `support_tickets(user_id, status)`
  - `idx_copax_user` on `co_passengers(user_id)`
  - `idx_shifts_staff` on `counter_shifts(staff_id, status)`
  - `idx_fines_train_date` on `inspector_fines(train_id, travel_date)`

---

## 3. Authentication & Security Model
- **Stateless HMAC-SHA256 JWT (`Authorization: Bearer <token>`):** Signed using `AUTH_SECRET` (Cloudflare Worker secret, never committed to git).
- **Claims:** `{ sub, role, staffId?, stationId?, zone?, iat, exp }`.
- **No `X-Staff-Role`:** All `/api/admin/*`, `/api/inspector/*`, `/api/media` writes, and `/api/user/*` derive identity exclusively from the verified token.
