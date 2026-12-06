# Rail Ticket Bangladesh (by Bangladesh Railway Official)

[![Monorepo: Turborepo](https://img.shields.io/badge/monorepo-turborepo-ef4444.svg)](https://turbo.build/)
[![Package Manager: pnpm](https://img.shields.io/badge/pnpm-12.x-orange.svg)](https://pnpm.io/)
[![Cloudflare Workers & DO](https://img.shields.io/badge/edge-Cloudflare%20Durable%20Objects-f38020.svg)](https://workers.cloudflare.com/)
[![Crypto: Ed25519](https://img.shields.io/badge/crypto-Ed25519%20Offline%20QR-006A4E.svg)](https://w3c.github.io/webcrypto/)
[![Design System: Stitch](https://img.shields.io/badge/design-Stitch%2013%20Screens-006A4E.svg)](#)

An open-source, edge-first national railway ticketing platform engineered for **Bangladesh Railway**, built to eliminate double-bookings during extreme Eid rush spikes with \$0 local dev cost on the Cloudflare ecosystem.

---

## 🏛️ Architecture Overview

```
                          [ Edge Cloudflare Network (275+ PoPs) ]
                                            │
                     ┌──────────────────────┴──────────────────────┐
                     ▼                                             ▼
          [ apps/web-pwa (Port 3000) ]                 [ apps/inspector-app (Port 3002) ]
          Passenger Web & Mobile PWA                   Offline-first TTE Inspector PWA
                     │                                             │
                     └──────────────────────┬──────────────────────┘
                                            ▼
                             [ services/edge-api (Hono) ]
                                            │
              ┌─────────────────────────────┼─────────────────────────────┐
              ▼                             ▼                             ▼
    [ CoachSeatDO (SQLite) ]       [ WaitingRoomDO (FIFO) ]       [ SettlementSaga ]
    1 instance per coach-date      Surge Queue Admission Valve    Payment Verification &
    • Route Segment Bitmask        • Tokenized 10-min passes      Automatic Rollback Refund
    • Atomic 5-Min Hold            • Sub-millisecond queue
    • 15-Min Scalper Cooldown
              │                             │                             │
              └─────────────────────────────┼─────────────────────────────┘
                                            ▼
                               [ packages/ticket-crypto ]
                               • Ed25519 Digital Signing
                               • 30-Second Rotating QR (TOTP)
                               • Scan Nonce Anti-Replay
```

---

## 📦 Monorepo Workspace Structure

| Package / App | Description | Tech Stack |
| :--- | :--- | :--- |
| **`apps/web-pwa`** | Passenger Web & Mobile PWA (Port 3000) | React 18, Vite, Tailwind CSS, i18n (`বাংলা \| EN`) |
| **`apps/inspector-app`** | Offline-First TTE Ticket Inspector (Port 3002) | React 18, Web Crypto Ed25519, Anti-Replay Cache |
| **`apps/admin-console`** | Railway Operations & Station Counter POS (Port 3001) | React 18, Durable Object Matrix, Surge Controls |
| **`services/edge-api`** | Cloudflare Workers API Gateway & Durable Objects | Hono.js, Durable Objects SQLite, Wrangler v3 |
| **`packages/db-schema`** | D1 Relational & Durable Object SQLite Schemas | Drizzle ORM, Bitmask Engine, Seed Data |
| **`packages/identity`** | Privacy-Preserving Porichoy KYC & BRIS Adapters | Web Crypto HMAC-SHA256, MockPorichoyAdapter |
| **`packages/payments`** | Unified Payments & Auto-Rollback Refund Engine | bKash, Nagad, SSLCommerz, MockSandboxGateway |
| **`packages/ticket-crypto`** | Cryptographic Ed25519 Signing & 30s Rotating QR | Web Crypto Subtle API, Anti-Replay Nonce Cache |
| **`design-references/stitch-exports/`** | Visual Source of Truth (13 Google Stitch exports) | HTML5, Tailwind CSS, Google Fonts |

---

## 🚀 Quickstart & Local Dev ($0 Cost)

### 1. Install Dependencies
```bash
pnpm install
```

### 2. Run Comprehensive Concurrency & Crypto Test Suite
```bash
pnpm test
```
*Verifies 22 tests across Route Segment Bitmasks, HMAC Privacy Hashing, Settlement Saga Rollback Refunds, and Offline Ed25519 Anti-Replay QR Verification.*

### 3. Build Entire Monorepo
```bash
pnpm build
```

### 4. Launch Applications Locally
In separate terminals:
- **Passenger PWA:** `pnpm --filter "@rail-bd/web-pwa" dev` (http://localhost:3000)
- **Station Counter & Ops Console:** `pnpm --filter "@rail-bd/admin-console" dev` (http://localhost:3001)
- **TTE Ticket Inspector PWA:** `pnpm --filter "@rail-bd/inspector-app" dev` (http://localhost:3002)
- **Cloudflare Edge API:** `pnpm --filter "@rail-bd/edge-api" dev` (http://localhost:8787)

---

## 🔑 Core Inventions

1. **Route Segment Bitmasking (`CoachSeatDO`):**
   - Non-overlapping intermediate stations on the same physical seat are booked concurrently (e.g. Passenger A books Dhaka ➔ Cumilla and Passenger B books Cumilla ➔ Chattogram on seat `CHA-12` without conflict).
2. **Atomic 5-Minute Hold + 15-Minute Anti-Scalper Cooldown:**
   - Durable Object Alarms release expired holds automatically and blacklist offending user hashes for 15 minutes to defeat bot cart-holding scalpers.
3. **Settlement Saga & Automated Rollback Refund:**
   - If an IPN payment arrives 1ms late after a hold expired, the saga automatically refunds 100% of the fare back to the customer's bKash/Nagad wallet without human intervention.
4. **Offline Ed25519 Anti-Replay QR (`apps/inspector-app`):**
   - Rotating 30-second TOTP token signed with Ed25519 private keys. TTEs verify authentic boarding passes offline inside train tunnels with zero network latency, while screenshot sharing is thwarted by single-use nonces.

---

**Developed for Bangladesh Railway Official.**
