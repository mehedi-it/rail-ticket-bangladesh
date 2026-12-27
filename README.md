# Rail Ticket Bangladesh (by Bangladesh Railway Official)

[![Monorepo: Turborepo](https://img.shields.io/badge/monorepo-turborepo-7C3AED.svg)](https://turbo.build/)
[![Package Manager: pnpm](https://img.shields.io/badge/pnpm-12.x-6D28D9.svg)](https://pnpm.io/)
[![Cloudflare Workers & DO](https://img.shields.io/badge/edge-Cloudflare%20Durable%20Objects-7C3AED.svg)](https://workers.cloudflare.com/)
[![Crypto: Ed25519](https://img.shields.io/badge/crypto-Ed25519%20Offline%20QR-5B21B6.svg)](https://w3c.github.io/webcrypto/)
[![Design System: Stitch](https://img.shields.io/badge/design-Stitch%2013%20Screens-5B21B6.svg)](#)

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

---

<div align="center">

## Engineered by Mehedi IT Solution — Enterprise Cloud & Edge SaaS Studio

[![Mehedi IT Solution](https://img.shields.io/badge/Mehedi%20IT%20Solution-Enterprise%20Engineering-7C3AED?style=for-the-badge)](https://mehediit.com)
[![GitHub Portfolio](https://img.shields.io/badge/GitHub%20Portfolio-@mehedi--it-6D28D9?style=for-the-badge&logo=github&logoColor=white)](https://github.com/mehedi-it)
[![Lead Architect](https://img.shields.io/badge/Lead%20Architect-@mdmehedisheikh-5B21B6?style=for-the-badge&logo=github&logoColor=white)](https://github.com/mdmehedisheikh)

**Looking to deploy this solution for your organization or build a custom enterprise platform?**  
We deliver production-grade Cloud SaaS, Next.js / React edge applications, and custom ERP/CRM systems tailored to your business workflow.

[![Call Now](https://img.shields.io/badge/Call-%2B8801788326333-7C3AED?style=flat-square&logo=phone&logoColor=white)](tel:+8801788326333)
[![WhatsApp](https://img.shields.io/badge/WhatsApp-%2B8801788326333-6D28D9?style=flat-square&logo=whatsapp&logoColor=white)](https://wa.me/8801788326333)
[![Email Sales](https://img.shields.io/badge/Email-sales%40mehediit.com-7C3AED?style=flat-square&logo=gmail&logoColor=white)](mailto:sales@mehediit.com)
[![Visit Website](https://img.shields.io/badge/Website-mehediit.com-5B21B6?style=flat-square&logo=google-chrome&logoColor=white)](https://mehediit.com)

| Direct Contact Channel | Details |
| :--- | :--- |
| **Call / Hotline** | [`+8801788326333`](tel:+8801788326333) |
| **WhatsApp** | [`+8801788326333`](https://wa.me/8801788326333) |
| **Sales & Business Email** | [`sales@mehediit.com`](mailto:sales@mehediit.com) |
| **Official Website** | [`https://mehediit.com`](https://mehediit.com) |
| **GitHub Portfolio** | [`github.com/mehedi-it`](https://github.com/mehedi-it) · Lead Architect: [`@mdmehedisheikh`](https://github.com/mdmehedisheikh) |

</div>
