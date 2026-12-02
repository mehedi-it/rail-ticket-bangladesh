import { spawn } from 'node:child_process';

const HEALTH_URL = 'http://localhost:8787/api/health';

async function waitForApiHealth(timeoutMs = 20000): Promise<void> {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(HEALTH_URL);
      if (res.ok) {
        console.log(`[DEMO] Edge API healthy at ${HEALTH_URL}`);
        return;
      }
    } catch {}
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error(`Timed out waiting for ${HEALTH_URL} after ${timeoutMs}ms`);
}

async function main() {
  console.log('================================================================');
  console.log('RAIL TICKET BANGLADESH (OPEN-SOURCE DEMO) — STARTING ALL APPS');
  console.log('================================================================');

  const apiProc = spawn('pnpm', ['--filter', '@rail-bd/edge-api', 'exec', 'tsx', 'src/dev-server.ts'], {
    stdio: 'inherit',
    shell: true,
  });

  await waitForApiHealth();

  console.log('Passenger Web PWA   : http://localhost:5173');
  console.log('Admin Console       : http://localhost:5174');
  console.log('TTE Inspector PWA   : http://localhost:5175');
  console.log('Edge API            : http://localhost:8787');
  console.log('================================================================\n');

  const procs = [
    apiProc,
    spawn('pnpm', ['--filter', '@rail-bd/web-pwa', 'exec', 'vite', '--port', '5173', '--host'], { stdio: 'inherit', shell: true }),
    spawn('pnpm', ['--filter', '@rail-bd/admin-console', 'exec', 'vite', '--port', '5174', '--host'], { stdio: 'inherit', shell: true }),
    spawn('pnpm', ['--filter', '@rail-bd/inspector-app', 'exec', 'vite', '--port', '5175', '--host'], { stdio: 'inherit', shell: true }),
  ];

  const shutdown = () => {
    for (const p of procs) p.kill();
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main().catch((err) => {
  console.error('[DEMO STARTUP ERROR]', err);
  process.exit(1);
});
