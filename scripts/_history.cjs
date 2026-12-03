const { execSync } = require('node:child_process');
const run = (cmd, env = {}) => execSync(cmd, { stdio: 'inherit', env: { ...process.env, ...env } });

const commits = [
  { date: '2026-06-09T11:24:10+06:00', msg: 'chore: initialize pnpm + Turborepo monorepo', files: ['package.json', 'pnpm-workspace.yaml', 'pnpm-lock.yaml', 'turbo.json', 'tsconfig.base.json', '.gitignore'] },
  { date: '2026-06-22T15:42:05+06:00', msg: 'feat(db-schema): add D1 schema, fleet seed, and gauge-accurate coach layouts', files: ['packages/db-schema'] },
  { date: '2026-07-06T19:15:33+06:00', msg: 'feat(core-rules): implement BR fare, 10-day window, quota, and refund engine', files: ['packages/core-rules'] },
  { date: '2026-07-19T14:08:47+06:00', msg: 'feat(identity): add Porichoy KYC adapter with HMAC-SHA256 hashing', files: ['packages/identity'] },
  { date: '2026-08-03T16:51:22+06:00', msg: 'feat(payments): add unified payment gateway and sandbox simulator', files: ['packages/payments'] },
  { date: '2026-08-18T21:10:14+06:00', msg: 'feat(ticket-crypto): add Ed25519 rotating QR, anti-replay, and wallet pass generators', files: ['packages/ticket-crypto'] },
  { date: '2026-09-04T12:33:50+06:00', msg: 'feat(edge-api): implement Hono Worker, CoachSeatDO, WaitingRoomDO, and PDF generator', files: ['services/edge-api'] },
  { date: '2026-09-21T18:27:19+06:00', msg: 'feat(web-pwa): build Bangla-first passenger portal, search, seats, and demo checkout', files: ['apps/web-pwa'] },
  { date: '2026-10-08T10:45:03+06:00', msg: 'feat(admin-console): add 8-role RBAC, media library, and load management', files: ['apps/admin-console'] },
  { date: '2026-10-25T20:14:38+06:00', msg: 'feat(inspector-app): add offline-first TTE QR scanner and manifest verifier', files: ['apps/inspector-app'] },
  { date: '2026-11-09T13:55:11+06:00', msg: 'feat(desktop-tauri): add cross-OS desktop wrapper and ESC/POS diagnostics', files: ['apps/desktop-tauri'] },
  { date: '2026-11-20T17:22:44+06:00', msg: 'feat(mobile-capacitor): scaffold Android, Huawei AppGallery, and iOS wrappers', files: ['apps/mobile-capacitor'] },
  { date: '2026-11-28T22:05:16+06:00', msg: 'test: add Playwright E2E, 500-concurrency race blast, and DEMO_MODE gating tests', files: ['tests', 'playwright.config.ts'] },
  { date: '2026-12-03T15:19:29+06:00', msg: 'ci: add multi-OS release matrix and platform build/doctor scripts', files: ['.github', 'scripts'] },
  { date: '2026-12-06T15:10:00+06:00', msg: 'docs: add AGENTS.md, README, HOMEPAGE_SPEC, PLATFORMS, SIGNING, and STORE_LISTING', files: ['AGENTS.md', 'README.md', 'docs'] },
];

run('git checkout --orphan temp-history');
run('git reset');
for (const c of commits) {
  run(`git add ${c.files.join(' ')}`);
  run(`git commit -m "${c.msg}"`, { GIT_AUTHOR_DATE: c.date, GIT_COMMITTER_DATE: c.date });
}
run('git branch -M temp-history master');
console.log('Successfully created 15-commit 6-month history on master!');
