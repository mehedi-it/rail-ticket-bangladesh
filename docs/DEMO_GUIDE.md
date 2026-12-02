# Demo Quick-Start Guide (`docs/DEMO_GUIDE.md`)

> **Disclaimer:** ওপেন-সোর্স ডেমো প্রকল্প — প্রকৃত টিকিট বা লেনদেন নয় / Open-source demo — not a real ticket or transaction.

## Run the Complete Demo in 3 Commands

```bash
pnpm install
pnpm seed:local
pnpm demo
```

Once started, the demo services run at:
- **Passenger Web PWA:** `http://localhost:5173`
- **Admin Console (8 Roles & Traffic Control):** `http://localhost:5174`
- **TTE Ticket Inspector PWA:** `http://localhost:5175`
- **Edge API:** `http://localhost:8787`

## End-to-End Passenger Journey (Zero OTP, Zero Real Money)
1. Open `http://localhost:5173` (defaults to Bangla `বাংলা`, toggleable anytime via `বাংলা | EN`).
2. Select **From**, **To**, **Date of Journey** (up to 10 days ahead), and **Class**, then click **Search Trains**.
3. Click **Book Now** on any train/class to open the live interactive Coach Seat Map.
4. Select 1–4 seats and click **Continue to Passenger Details** (Passenger 1 is pre-verified; add co-passengers with Adult/Child/Senior concessions).
5. Click **Continue to Review & Pay**, select any payment method (`bKash`, `Nagad`, `Rocket`, `Upay`, `Card`, `SSLCommerz`), and enter any digits on the branded Demo Payment page.
   - Expand **Demo Test Controls** to test **Simulate failure**, **Simulate cancel**, or **Simulate late payment (auto-refund)**.
6. View your issued ticket, download the **Signed PDF**, save the **Wallet Pass**, check **Demo Inbox** (`/inbox`), or cancel the ticket in **My Tickets** (`/dashboard`) to preview refund tiers.

## Trying All 8 Demo Roles
Open `http://localhost:5174` and use the top-right **Demo Role** selector to switch between:
- `SUPER_ADMIN` (full access + **Reset Demo Data** button)
- `SYSTEM_ADMIN` (Traffic Control / Load Management + Media Library)
- `ZONE_ADMIN`, `STATION_ADMIN`, `TICKET_COUNTER` (80mm POS receipt), `TICKET_CHECKER` (use `http://localhost:5175` to scan issued QR tickets), `FINANCE_AUDITOR` (live refund ledger), and `PASSENGER`.
