# AI Engineering Guidelines (`AGENTS.md`)

> **Project:** Rail Ticket Bangladesh (**Open-Source Demo**) — `pnpm` + Turborepo monorepo.

## What To Do
1. **Use Centralized API Config:** Always import `getApiBaseUrl()` from `@rail-bd/core-rules` in frontend/native apps (`apps/web-pwa`, `apps/admin-console`, `apps/inspector-app`, `apps/desktop-tauri`, `apps/mobile-capacitor`).
2. **Use Local Assets Only:** Keep all images/icons/SVGs under `/media/` and fonts locally bundled via `@fontsource/noto-serif-bengali`. Default UI language is Bangla (`bn`) with `বাংলা | EN` toggle and body font `>= 16px`.
3. **Keep Demo Disclaimer & Attribution:** Every app must display `"ওপেন-সোর্স ডেমো প্রকল্প — প্রকৃত টিকিট বা লেনদেন নয় / Open-source demo — not a real ticket or transaction."` and `Mehedi IT Solution` (`01788326333`).
4. **Verify Before Reporting:** Run `pnpm build`, `pnpm test`, `pnpm run doctor` (when stack is running), `npx tsx scripts/audit-forbidden-terms.ts`, and `npx tsx scripts/audit-images.ts`.

## What NOT To Do
1. **Do NOT Impersonate Official Government Service:** Never use `"by Bangladesh Railway Official"` or claim to be the official Bangladesh Railway portal.
2. **Do NOT Expose Internal/Forbidden Terms in UI:** Never render `"Eid"`, `"ঈদ"`, `"Cloudflare"`, `"Durable Object"`, `"Worker"`, `"D1"`, `"R2"`, `"Saga"`, or `"Miniflare"` in passenger/admin/inspector UI strings.
3. **Do NOT Add External URLs at Runtime:** Zero external image, font, or script URLs (`http://`/`https://` CDN links).
4. **Do NOT Store Raw NID/BRN or Secrets:** Only store salted `HMAC-SHA256` hashes + last 4 digits. Never commit `.env`, `.dev.vars`, `*.keystore`, `*.jks`, `*.p12`, or `agconnect-services.json`.
5. **Do NOT Bypass `DEMO_MODE`:** Keep demo login, `reset-demo`, demo payment simulator, and `/api/test-error` gated behind `DEMO_MODE === "true"`.
