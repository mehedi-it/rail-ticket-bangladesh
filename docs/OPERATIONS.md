# Operations & Load Management Guide (`docs/OPERATIONS.md`)

## 1. Internal Traffic Control (Load Management)
The platform includes an internal traffic-shaping and atomic seat-locking engine designed to handle extreme peak-season concurrency without exposing internal infrastructure terminology to passengers.

- **Access Control:** The **Traffic Control (Load Management)** tab in `apps/admin-console` is strictly role-gated to `SUPER_ADMIN` and `SYSTEM_ADMIN`.
- **Controls Available:**
  - **Admission Rate:** Current requests admitted per second.
  - **Active Holds:** Live count of 5-minute seat locks.
  - **Conflict Rate:** Percentage of concurrent requests rejected with `409 SEAT_TAKEN`.
  - **Manual Request Throttle:** `NORMAL` (1,200/s), `MODERATE` (500/s), `STRICT` (150/s).

## 2. Load & Concurrency Testing (`pnpm test:load`)
Run the built-in 500-concurrency HTTP blast & late-webhook auto-refund test:
```bash
pnpm test:load
```
This fires 500 simultaneous `POST /api/hold` requests for the exact same seat, asserting:
- Exactly **1** request acquires the atomic hold (`200 OK`).
- Exactly **499** requests are rejected cleanly (`409 SEAT_TAKEN`).
- A simulated late payment webhook triggers an automatic **100% refund** to the Demo Wallet.
- The signed PDF boarding pass endpoint returns a valid `%PDF-` binary with embedded Ed25519 QR.

## 3. Route-Level JS Budget (`apps/web-pwa`)
Code-splitting via `React.lazy` keeps initial route payloads lean:
- Core shell (`index.js`): ~63.5 kB gzipped
- `HomePage`: ~6.6 kB gzipped
- `SearchResultsPage`: ~3.9 kB gzipped
- `SeatSelectionPage`: ~3.7 kB gzipped
- `CheckoutPage`: ~4.4 kB gzipped
- `TicketViewPage`: ~12.6 kB gzipped

## 4. Security & Auditability
- **Input Validation:** `zod` schema validation on payment initiation, IPN, registration, and admin endpoints.
- **Identity Privacy:** Raw NID/BRN numbers are never stored; only salted `HMAC-SHA256` hashes and last 4 digits are retained.
- **Audit Log:** Every hold, payment, refund, QR scan, throttle change, and demo reset is recorded in the audit ledger (`/api/admin/audit-logs`).
