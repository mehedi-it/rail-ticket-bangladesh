# All-Platform Architecture Strategy (`docs/PLATFORMS.md`)

> **Disclaimer:** ওপেন-সোর্স ডেমো প্রকল্প — প্রকৃত টিকিট বা লেনদেন নয় / Open-source demo — not a real ticket or transaction.

## 1. Unified Core Strategy
All platform clients share the exact same React + TypeScript web applications and core packages:
- **Shared Core Packages:** `@rail-bd/core-rules` (fare, VAT, quota, refund tiers, centralized `getApiBaseUrl`, design tokens), `@rail-bd/db-schema`, `@rail-bd/identity`, `@rail-bd/payments`, `@rail-bd/ticket-crypto`.
- **Shared Web UIs:**
  - `apps/web-pwa` — **Passenger Mode**
  - `apps/admin-console` — **Station Counter POS & Operations Mode**
  - `apps/inspector-app` — **TTE Ticket Inspector Mode**

## 2. Target Platforms

| Platform | Wrapper / Runtime | Modes Covered | Build Outputs | Notes |
|---|---|---|---|---|
| **Web / PWA** | Vite + React + Service Worker | Passenger, Counter, Inspector | `dist/` static assets | Offline shell + cached tickets |
| **Windows** | Tauri v2 (`apps/desktop-tauri`) | Passenger, Station Counter POS, TTE Inspector | `.exe` (NSIS), `.msi` (WiX) | Requires Rust (`cargo`) + MSVC Build Tools |
| **macOS** | Tauri v2 (`apps/desktop-tauri`) | Passenger, Station Counter POS, TTE Inspector | `.dmg` (universal `arm64` + `x64`) | Requires macOS runner + Xcode |
| **Linux** | Tauri v2 (`apps/desktop-tauri`) | Passenger, Station Counter POS, TTE Inspector | `.AppImage`, `.deb`, `.rpm` | Requires Linux runner + WebKitGTK |
| **Android (Google Play / Sideload)** | Capacitor (`apps/mobile-capacitor`, `play` flavor) | Passenger, Station Counter POS, TTE Inspector | `.aab` (Play Store), `.apk` (sideload) | `minSdk 24`, Camera QR, NFC, Biometric, Wallet Pass |
| **Huawei AppGallery** | Capacitor (`apps/mobile-capacitor`, `huawei` flavor) | Passenger, Station Counter POS, TTE Inspector | `.apk` / `.aab` (`huawei` flavor) | **Zero Google Play Services**, HMS Scan/Push Kit + pure-web fallback. HarmonyOS NEXT requires a separate future ArkTS web-wrapper (does not run Android APKs). |
| **iOS (App Store / TestFlight)** | Capacitor (`apps/mobile-capacitor/ios`) | Passenger, Station Counter POS, TTE Inspector | Xcode Workspace (`.xcworkspace` -> `.ipa`) | Requires macOS + Xcode + Apple Developer account. Core NFC is read-only (no HCE); QR is primary. |

## 3. Server Address, CORS & Cleartext HTTP Policy
- Desktop & Mobile builds do **not** hardcode `localhost`.
- On first launch in a native shell (`__TAURI_INTERNALS__` or `Capacitor`), the user is presented with a **Server Address Setup** modal to enter their LAN/staging API URL (e.g. `http://192.168.0.100:8787/api`) and test `/health` connectivity.
- **Non-Demo CORS Allowlist (`CORS_ORIGINS`):** Production/non-demo builds must include native shell origins in `CORS_ORIGINS`:
  `tauri://localhost,http://tauri.localhost,capacitor://localhost,http://localhost`
- **Cleartext HTTP / ATS Policy (Android & iOS):**
  - **Demo / Debug Flavors Only:** Android `usesCleartextTraffic="true"` (via `src/demo/AndroidManifest.xml` + `network_security_config.xml`) and iOS `NSAllowsLocalNetworking` / `NSAllowsArbitraryLoads` are enabled **only** in `demo`/`debug` builds so phones can reach a LAN dev server (`http://192.168.x.x:8787`).
  - **Production Flavors:** Cleartext HTTP is disabled (`usesCleartextTraffic="false"`, strict ATS); all traffic requires **HTTPS**.
- `VITE_DEMO_MODE` / `DEMO_MODE` controls demo features cleanly across web, desktop, mobile, and API.
