# Dashboard & Role Audit (`Rail Ticket Bangladesh — Open-Source Demo`)

> **Audit Scope:** Read-only code inspection + live click-through verification on `https://rail-ticket-bangladesh.mehedi-it-solution.workers.dev/` (deployed commit `5c3b80b`, Version ID `18df10d6-d2a4-456c-a77c-10b5de159d3d`).

---

## 1. Per-Role Feature, Tab, Button & Widget Matrix

### Legend
- **Data source:** `REAL` (read/written via API & persisted in DO/session), `IN-MEMORY` (Worker isolate memory; lost on reset/eviction), `HARDCODED/MOCK` (static in frontend or `localStorage`-only), `NONE` (placeholder/no-op).
- **Status:** `WORKING`, `PARTIAL`, `BROKEN`, `EMPTY`.

| Role | Menu/Widget | Route | Component file | API endpoint used | Data source | Status | Evidence |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **PASSENGER** | One-Click Demo Login (`PASSENGER`) | `/login` | `apps/web-pwa/src/pages/PublicInfoPages.tsx` | `POST /api/auth/demo-login` | `IN-MEMORY` + `localStorage` | `WORKING` | Clicked on deployed `/login`; `POST /api/auth/demo-login [200]`, redirected to `/dashboard`. |
| **PASSENGER** | Refund Wallet Balance (`৳৬৩৮`) | `/dashboard` | `apps/web-pwa/src/pages/DashboardPage.tsx` | `GET /api/user/wallet` | `IN-MEMORY` | `WORKING` | Loaded on `/dashboard`; `GET /api/user/wallet [200]` rendered `৳৬৩৮`. Screenshot: `steps\618\media_0.png`. |
| **PASSENGER** | Upcoming / Past / Cancelled Tabs | `/dashboard` | `apps/web-pwa/src/pages/DashboardPage.tsx` | `GET /api/user/tickets` | `IN-MEMORY` | `WORKING` | `GET /api/user/tickets [200]` rendered `BDUP702A`, `BDUP788B` under `আসন্ন যাত্রা`; tabs switch cleanly. |
| **PASSENGER** | `টিকিট দেখুন` (View Pass) + Rotating QR | `/ticket/:pnr` | `apps/web-pwa/src/pages/TicketViewPage.tsx` | `GET /api/bookings/ticket/:pnr` | `IN-MEMORY` | `WORKING` | Verified live on `/ticket/BDDKKOEQ` after demo purchase; QR & PNR rendered. |
| **PASSENGER** | `PDF` Download Button | `/dashboard`, `/ticket/:pnr` | `apps/web-pwa/src/pages/DashboardPage.tsx` | `GET /api/bookings/ticket/:pnr/pdf` | `IN-MEMORY` (generated PDF) | `WORKING` | Clicked `পিডিএফ ডাউনলোড`; returned `200 OK` PDF file download. |
| **PASSENGER** | `বাতিল` (Cancel Preview & Confirm) | `/dashboard` | `apps/web-pwa/src/pages/DashboardPage.tsx` | `GET /api/bookings/cancel-preview`, `POST /api/bookings/cancel` | `IN-MEMORY` | `WORKING` | Code + API routes verified; modal computes tier deduction and updates `localTicketStore` & `localWalletLedger`. |
| **PASSENGER** | Public Verify / Refund / Notices / Help / Contact / Inbox | `/verify`, `/refund`, `/notices`, `/help`, `/contact`, `/inbox` | `apps/web-pwa/src/pages/PublicInfoPages.tsx` | `GET /api/tickets/verify`, `GET /api/user/wallet`, `GET /api/user/inbox` | `IN-MEMORY` / `HARDCODED/MOCK` (Notices/Help/Contact) | `WORKING` | All 6 routes loaded `200 OK` on deployed site with 0 console errors. |
| **SUPER_ADMIN** | Demo Login + Role Switcher (`SUPER_ADMIN`) | `/login` → `/admin` | `apps/admin-console/src/App.tsx` | `POST /api/auth/demo-login` | `IN-MEMORY` + `localStorage` | `WORKING` | `POST /api/auth/demo-login [200]`, redirected to `/admin` with `TRAFFIC` tab active. |
| **SUPER_ADMIN** | `Reset Demo Data` Button | `/admin` (header) | `apps/admin-console/src/App.tsx` | `POST /api/admin/reset-demo` | `IN-MEMORY` | `WORKING` | Header button visible only for `SUPER_ADMIN`; calls `POST /api/admin/reset-demo` with `X-Staff-Role: SUPER_ADMIN`. |
| **SUPER_ADMIN** | `Station Counter POS` Tab (`Issue Counter Ticket`) | `/admin` | `apps/admin-console/src/App.tsx` | None | `HARDCODED/MOCK` | `PARTIAL` | Renders form & 80mm receipt (`steps\654\media_0.png`), but `handleIssueCounterTicket()` only generates `Math.random()` PNR in React state; makes 0 API calls and seat `GA-08` is hardcoded. |
| **SUPER_ADMIN** | `Media Library` Tab + `MediaLibraryModal` | `/admin` | `apps/admin-console/src/components/MediaLibraryModal.tsx` | Hardcoded `http://127.0.0.1:8787/api/media` | `HARDCODED/MOCK` (fallback) | `BROKEN` | `MediaLibraryModal.tsx:46` hardcodes `http://127.0.0.1:8787/api/media` instead of `getApiBaseUrl()`, failing in production and falling back to 4 static mock SVGs. |
| **SUPER_ADMIN** | `Staff Roster (8 Roles)` Tab | `/admin` | `apps/admin-console/src/App.tsx` | None (ignores `GET /api/admin/staff`) | `HARDCODED/MOCK` | `PARTIAL` | Renders 8 rows from static `DEMO_STAFF_USERS` import; no search, filter, add, edit, or API call. |
| **SUPER_ADMIN** | `Permissions Matrix` Tab | `/admin` | `apps/admin-console/src/App.tsx` | None | `HARDCODED/MOCK` | `PARTIAL` | Renders 8 role-switch buttons (including `PASSENGER` & `TICKET_CHECKER` which trigger `RoleGuard` redirect out of `/admin`). |
| **SUPER_ADMIN** | `Finance & Refund Audit` Tab | `/admin` | `apps/admin-console/src/App.tsx` | `GET /api/admin/refunds`, `GET /api/admin/audit-logs` | `IN-MEMORY` | `WORKING` | Live `GET /api/admin/refunds [200]` and `GET /api/admin/audit-logs [200]` observed on `/admin`. |
| **SUPER_ADMIN** | `Traffic Control (Load Management)` Tab | `/admin` | `apps/admin-console/src/App.tsx` | `GET /api/admin/traffic`, `POST /api/admin/traffic/throttle` | `IN-MEMORY` | `WORKING` | Live `GET /api/admin/traffic [200]` and `POST /api/admin/traffic/throttle [200]` verified on `MODERATE` / `STRICT` clicks (`steps\647\media_0.png`). |
| **SYSTEM_ADMIN** | `/admin` Workspace (Default: `TRAFFIC`) | `/login` → `/admin` | `apps/admin-console/src/App.tsx` | Same as `SUPER_ADMIN` (minus Reset Demo) | `IN-MEMORY` / `HARDCODED/MOCK` | `PARTIAL` | `TRAFFIC` & `REFUNDS` work via API; `COUNTER`/`MEDIA`/`STAFF` share the same mock/broken gaps above. |
| **ZONE_ADMIN** | `/admin` Workspace (Default: `STAFF`) | `/login` → `/admin` | `apps/admin-console/src/App.tsx` | `GET /api/admin/refunds`, `GET /api/admin/audit-logs` | `HARDCODED/MOCK` / `IN-MEMORY` | `PARTIAL` | Opens `/admin` on `STAFF` tab (static `DEMO_STAFF_USERS`, not zone-filtered). `TRAFFIC` tab is hidden. |
| **STATION_ADMIN** | `/admin` Workspace (Default: `COUNTER`) | `/login` → `/admin` | `apps/admin-console/src/App.tsx` | `GET /api/admin/refunds`, `GET /api/admin/audit-logs` | `HARDCODED/MOCK` / `IN-MEMORY` | `PARTIAL` | Opens `/admin` on `COUNTER` tab (frontend-only mock POS). `TRAFFIC` tab is hidden. |
| **TICKET_COUNTER** | `/admin` Workspace (Default: `COUNTER`) | `/login` → `/admin` | `apps/admin-console/src/App.tsx` | `GET /api/admin/refunds`, `GET /api/admin/audit-logs` | `HARDCODED/MOCK` | `PARTIAL` | Redirects to `/admin` on `COUNTER` tab (`POST /api/auth/demo-login [200]`), but `Issue Counter Ticket` does not persist to backend. |
| **FINANCE_AUDITOR** | `/admin` Workspace (Default: `REFUNDS`) | `/login` → `/admin` | `apps/admin-console/src/App.tsx` | `GET /api/admin/refunds`, `GET /api/admin/audit-logs` | `IN-MEMORY` | `WORKING` | Opens `/admin` on `REFUNDS` tab; live refund ledger and audit logs load (`200 OK`). |
| **TICKET_CHECKER** | `Scan QR / NFC` Tab (`Simulate Valid/Expired/Forged`, Manual Verify) | `/login` → `/inspector` | `apps/inspector-app/src/App.tsx` | `POST /api/inspector/scan` + local Ed25519 fallback | `IN-MEMORY` + WebCrypto | `PARTIAL` | Live `POST /api/inspector/scan` returned `409 Conflict` when clicking `Scan Valid QR` on an already-scanned demo ticket (`steps\667\media_0.png`); local fallback handles offline/forged/expired. |
| **TICKET_CHECKER** | `Coach Manifest (6)` Tab (`Search`, `Coach Filter`, `Check In`) | `/inspector` | `apps/inspector-app/src/App.tsx` | None (ignores `GET /api/inspector/manifest`) | `HARDCODED/MOCK` (`localStorage`) | `PARTIAL` | Renders 6 hardcoded `INITIAL_MANIFEST` rows (`steps\673\media_0.png`). Search & coach filter work locally; `Check In` only writes `localStorage` (`tte_offline_manifest`). |

---

## 2. Persistence Map (Deployed Cloudflare Worker)

On the deployed Worker (`rail-ticket-bangladesh.mehedi-it-solution.workers.dev`), **D1 = None**, **KV = None**, **R2 = None** (zero external DB bindings).

| Entity | Deployed Storage Location | Survives Redeploy? | Survives Isolate Idle Eviction? | Survives 6-Hour Lazy Reset? |
| :--- | :--- | :--- | :--- | :--- |
| **Users (`user_citizen_01`, registered users)** | Worker in-memory `localUserStore` (`Map`) + browser `localStorage` (`user_profile`, `rail_bd_citizen`, `auth_token`) | Browser `localStorage` only; newly registered users in Worker memory are lost | Browser `localStorage` only | Yes (`localUserStore` is not cleared by `maybeLazyDemoReset`, but isolate restarts clear it) |
| **Seat Locks / Coach Availability** | Durable Object `CoachSeatDO` SQLite (`COACH_SEAT_DO`) + in-memory `inMemoryCoachDoMap` fallback | **Yes** (DO SQLite persists across redeploys) | **Yes** (DO SQLite persists) | `inMemoryCoachDoMap` is cleared by `maybeLazyDemoReset`; DO SQLite holds persist until expiry |
| **Waiting Room Queue** | Durable Object `WaitingRoomDO` (`WAITING_ROOM_DO`) | **Yes** | **Yes** | **Yes** |
| **Bookings / Tickets** | Worker in-memory `localTicketStore` (`Map`) | **No** (re-seeds 5 demo tickets on boot) | **No** | **No** (`maybeLazyDemoReset` clears & re-seeds `seedRichDemoActivity()`) |
| **Passengers (on tickets)** | Embedded inside `localTicketStore` records | **No** | **No** | **No** |
| **Payments** | Worker in-memory `localPaymentStore` (`Map`) | **No** | **No** | **No** |
| **Refunds / Wallet Ledger** | Worker in-memory `localWalletLedger` (`Array`) | **No** (re-seeds ৳638 demo refund) | **No** | **No** |
| **Staff Roster** | Hardcoded `DEMO_STAFF_USERS` in `@rail-bd/db-schema` + `localStaffStore` (`Map`) | **Yes** (hardcoded bundle) | **Yes** | **Yes** |
| **Notices / Help / Contact** | Hardcoded JSX arrays in `apps/web-pwa/src/pages/PublicInfoPages.tsx` | **Yes** (static bundle) | **Yes** | **Yes** |
| **Media Library** | Worker in-memory `localMediaStore` (`Map`) + static `/media/*` assets in `ASSETS` | Static `/media/*` **Yes**; uploaded items **No** | Static **Yes**; uploads **No** | Static **Yes** |
| **Audit Logs** | Worker in-memory `localAuditLogs` (`Array`) | **No** | **No** | **No** |
| **Settings / Throttle Mode** | Worker in-memory `trafficControlState` + browser `localStorage` (`rail_bd_lang`, `rail_bd_api_url`, `active_role`) | `localStorage` **Yes**; `trafficControlState` **No** | `localStorage` **Yes**; `trafficControlState` **No** | `trafficControlState` persists until isolate eviction |

---

## 3. Broken, Dead, or Mocked Buttons & Links

1. **`apps/admin-console/src/components/MediaLibraryModal.tsx` (lines 46 & upload):** Hardcodes `http://127.0.0.1:8787/api/media` instead of `getApiBaseUrl()`. Fails in production (Mixed Content / refused) and falls back to 4 static mock items.
2. **`apps/admin-console/src/App.tsx` (`handleIssueCounterTicket`, line 192):** `Issue Counter Ticket` creates a random PNR string in React state only — calls **no API** and does not reserve any seat in `CoachSeatDO` or `localTicketStore`.
3. **`apps/inspector-app/src/App.tsx` (`toggleCheckIn`, line 59):** Only updates `localStorage` (`tte_offline_manifest`); never calls the backend or updates `boardedSeatsSet`.
4. **`apps/admin-console/src/App.tsx` (`Demo Role` `<select>` & `MATRIX` buttons):** Includes `PASSENGER` and `TICKET_CHECKER` inside `/admin`, which immediately triggers `RoleGuard` to kick the user out of `/admin` when selected.
5. **`apps/inspector-app/src/App.tsx` (`Simulate Valid QR`):** Re-uses a fixed demo payload/timestamp window against `POST /api/inspector/scan`, returning `409 Conflict` (`REPLAY`) once the demo PNR/nonce is recorded in the isolate.

---

## 4. `services/edge-api` Endpoint Inventory & Usage

### Used by UI
- `GET /api/health` (`HeaderFooter.tsx`)
- `GET /api/stations` (`HomePage.tsx`, `SearchResultsPage.tsx`)
- `GET /api/trains/search` (`SearchResultsPage.tsx`)
- `GET /api/trains/:trainId/coaches/:coachCode/layout` (`SeatSelectionPage.tsx`)
- `POST /api/auth/register` (`RegistrationPage.tsx`)
- `POST /api/auth/demo-login` (`auth.tsx` / `LoginPage` / `Quick Role Switcher`)
- `POST /api/bookings/hold` (`SeatSelectionPage.tsx`)
- `POST /api/bookings/confirm` (`CheckoutPage.tsx`)
- `POST /api/payments/initiate` (`CheckoutPage.tsx`)
- `GET /api/bookings/cancel-preview`, `POST /api/bookings/cancel` (`DashboardPage.tsx`)
- `GET /api/tickets/verify` (`VerifyTicketPage`)
- `GET /api/user/wallet`, `GET /api/user/tickets`, `GET /api/user/inbox` (`DashboardPage.tsx`, `RefundPage`, `DemoInboxPage`)
- `GET /api/bookings/ticket/:pnr`, `GET /api/bookings/ticket/:pnr/pdf` (`TicketViewPage.tsx`, `DashboardPage.tsx`)
- `POST /api/inspector/scan` (`inspector-app`)
- `GET /api/admin/traffic`, `POST /api/admin/traffic/throttle`, `GET /api/admin/refunds`, `GET /api/admin/audit-logs`, `POST /api/admin/reset-demo` (`admin-console`)

### Exist in `services/edge-api` with NO UI Caller
- `GET /api/test-error` (test-only error route)
- `GET /api/rules`
- `GET /api/media`, `POST /api/media/upload`, `GET /api/media/:id`, `DELETE /api/media/:id` (`MediaLibraryModal` hits hardcoded `127.0.0.1:8787` instead of `getApiBaseUrl()`)
- `GET /api/auth/roles/demo`, `POST /api/auth/login`, `GET /api/auth/user/:id`, `GET /api/auth/demo-login`
- `GET /api/admin/staff` (Admin Console uses static `DEMO_STAFF_USERS` instead)
- `POST /api/hold`, `POST /api/payments/ipn`, `GET /api/ticket/:pnr/pdf`, `GET /api/bookings/ticket/:pnr/wallet-pass`
- `GET /api/coaches/:id/seats`, `GET /api/bookings`
- `GET /api/inspector/manifest` (Inspector App uses hardcoded `INITIAL_MANIFEST` instead)

---

## 5. Missing States & List Controls

| Screen / Tab | Loading State | Empty State | Error State | Search / Filter / Pagination / Export |
| :--- | :--- | :--- | :--- | :--- |
| **Passenger `/dashboard`** | Yes | Yes | **Missing** (swallows API errors) | **No** search, pagination, or CSV export |
| **Admin `COUNTER`** | **Missing** | N/A | **Missing** | Hardcoded 15 trains, no seat picker, no receipt export/print |
| **Admin `STAFF`** | N/A | N/A | N/A | **No** search, zone/role filter, pagination, or export |
| **Admin `REFUNDS` & `Audit Logs`** | **Missing** | Yes | **Missing** (`.catch(() => ({ refunds: [] }))`) | **No** search, date/status filter, pagination, or CSV export |
| **Admin `TRAFFIC`** | **Missing** | N/A | **Missing** | No throttle confirmation or error banner |
| **Inspector `MANIFEST`** | **Missing** (no API) | **Missing** (blank list if 0 matches) | **Missing** | Has search & coach filter; **no** pagination or export |

---

## 6. Role-Guard & Security Audit

- **Route-Level (`apps/web-pwa/src/App.tsx`):**
  - `PASSENGER` → `/admin` and `/inspector` both redirect to `/dashboard` (**verified live**).
  - `TICKET_CHECKER` → `/admin` redirects to `/inspector` (**verified live**).
  - `SUPER_ADMIN`, `SYSTEM_ADMIN`, `ZONE_ADMIN`, `STATION_ADMIN`, `TICKET_COUNTER`, `FINANCE_AUDITOR` → all share `/admin`.
- **Gaps Inside `/admin` & Backend:**
  - Inside `/admin`, `ZONE_ADMIN`, `STATION_ADMIN`, `TICKET_COUNTER`, and `FINANCE_AUDITOR` can still click into `COUNTER`, `MEDIA`, `STAFF`, `MATRIX`, and `REFUNDS` tabs (only `TRAFFIC` and `Reset Demo Data` are hidden).
  - The in-page `Demo Role` dropdown lets any `/admin` user switch themselves to `SUPER_ADMIN` in client state.
  - `/api/admin/refunds`, `/api/admin/audit-logs`, and `/api/media/*` do not check `X-Staff-Role` or bearer token permissions on the backend.

---

## 7. Mobile/Responsive & Bangla/English Gaps

- **Bangla/English Gaps:**
  - **`apps/inspector-app/src/App.tsx`:** **100% English-only** — no Bangla labels and no `বাংলা | EN` toggle.
  - **`apps/admin-console/src/App.tsx`:** ~25+ untranslated English strings even when `lang === 'bn'` (`Train`, `Coach`, `Passenger Name`, `NID (10/17 Digits)`, `80mm Thermal POS Receipt Preview`, `Hero Banner Asset`, `Featured Train Photo`, `Open Media Library`, `Role`, `Username`, `Full Name`, `Zone`, `8-Role RBAC Permissions Matrix`, `Admission Rate`, `Active Holds`, `Conflict Rate`, `Gateway Latency`, `Manual Request Throttle`, `No refunds recorded yet...`).
  - **`apps/web-pwa/src/pages/TicketViewPage.tsx` / `PublicInfoPages.tsx`:** Minor mixed labels (`PNR:`, `Status:`, `e.g. BD7K2P9Q`).
- **Mobile (`390px`) Gaps:**
  - `Admin` `STAFF` table (`apps/admin-console/src/App.tsx:431`) lacks `overflow-x-auto`, risking horizontal overflow on narrow viewports.
  - Embedded `/admin` and `/inspector` render duplicate `<header>` and `<footer>` blocks inside `web-pwa`'s own `<TopHeader />` and `<Footer />`.

---

## 8. Ranked Summary (Blunt Assessment)

### Fully Working
1. **Passenger Core Flow (`/`, `/search`, `/book/seats`, `/book/checkout`, `/ticket/:pnr`, `/dashboard`, `/verify`, `/refund`):** Live search, `CoachSeatDO` seat holds, demo payment, PNR generation, QR code, PDF download, and cancellation/refund calculation all work end-to-end.
2. **8-Role One-Click Login & Top-Level Route Guards (`/login`, `/dashboard`, `/admin`, `/inspector`):** All 8 demo logins persist tokens/roles and route to their respective portals; `PASSENGER` and `TICKET_CHECKER` are blocked from `/admin`.
3. **Admin `TRAFFIC` & `REFUNDS` Tabs:** Live `/api/admin/traffic`, `/api/admin/traffic/throttle`, `/api/admin/refunds`, and `/api/admin/audit-logs` all return `200 OK` and update in-memory state.

### Fake / Mock / Partial
1. **Admin `COUNTER` POS (`Issue Counter Ticket`):** Pure frontend `Math.random()` PNR generator with hardcoded `GA-08` seat and zero backend persistence.
2. **Inspector `MANIFEST` Tab:** Hardcoded 6-row `INITIAL_MANIFEST` + `localStorage` only; ignores `GET /api/inspector/manifest` and never syncs check-ins to the server.
3. **Admin `MediaLibraryModal`:** Broken in production because it hardcodes `http://127.0.0.1:8787/api/media`, silently falling back to 4 mock SVGs.
4. **Admin `STAFF` Roster:** Reads static `DEMO_STAFF_USERS` instead of `GET /api/admin/staff`.
5. **Ephemeral Worker Persistence:** Bookings, tickets, refunds, payments, and audit logs live in Worker isolate memory (`Map`/`Array`), so they reset on redeploy, isolate eviction, or the 6-hour lazy reset.

### Missing
1. **Granular Admin Tab & Backend RBAC Enforcement:** `TICKET_COUNTER`, `STATION_ADMIN`, `ZONE_ADMIN`, and `FINANCE_AUDITOR` are not restricted from each other's tabs in `/admin`, and several `/api/admin/*` routes lack server-side role checks.
2. **Bangla Translation in Inspector App & Admin Forms/Tables:** Inspector has zero Bangla UI; Admin forms/metrics remain English-only.
3. **List Controls & Error States:** No pagination, CSV/JSON export, or API error banners on `/dashboard` lists, `STAFF`, `REFUNDS`, `Audit Logs`, or `MANIFEST`.
4. **Embedded Layout Deduplication:** `/admin` and `/inspector` render nested `<header>`/`<main>`/`<footer>` inside `web-pwa`.
