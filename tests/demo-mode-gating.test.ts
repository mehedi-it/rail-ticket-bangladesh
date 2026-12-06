import { app } from '../services/edge-api/src/index';

let passed = 0;
let failed = 0;

function assert(cond: boolean, msg: string) {
  if (cond) {
    console.log(`[PASS] ${msg}`);
    passed++;
  } else {
    console.error(`[FAIL] ${msg}`);
    failed++;
  }
}

async function run() {
  console.log('================================================================');
  console.log('DEMO_MODE GATING VERIFICATION (DEMO_MODE=true vs DEMO_MODE=false)');
  console.log('================================================================\n');

  const demoEnv = { DEMO_MODE: 'true', ENVIRONMENT: 'development', CORS_ORIGINS: 'http://localhost:5173' } as any;
  const prodEnv = { DEMO_MODE: 'false', ENVIRONMENT: 'production', CORS_ORIGINS: 'https://raildemo.example.com' } as any;

  // 1. DEMO_MODE=true -> demo endpoints active
  const r1 = await app.request('http://localhost:8787/api/auth/roles/demo', { method: 'GET' }, demoEnv);
  assert(r1.status === 200, `DEMO_MODE=true: GET /api/auth/roles/demo returns 200 (got ${r1.status})`);

  const loginRes = await app.request('http://localhost:8787/api/auth/demo-login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ role: 'SUPER_ADMIN' }),
  }, demoEnv);
  const loginJson = (await loginRes.json()) as any;

  const r2 = await app.request('http://localhost:8787/api/admin/reset-demo', {
    method: 'POST',
    headers: { Authorization: `Bearer ${loginJson.token}` },
  }, demoEnv);
  assert(r2.status === 200, `DEMO_MODE=true: POST /api/admin/reset-demo returns 200 (got ${r2.status})`);

  // 2. DEMO_MODE=false -> demo endpoints return 404 JSON with CORS
  const gatedRoutes: Array<{ method: string; path: string; body?: any }> = [
    { method: 'GET', path: '/api/auth/roles/demo' },
    { method: 'POST', path: '/api/auth/login', body: { username: 'superadmin' } },
    { method: 'POST', path: '/api/admin/reset-demo' },
    { method: 'POST', path: '/api/payments/initiate', body: { pnr: 'BD1234', method: 'BKASH' } },
    { method: 'POST', path: '/api/payments/ipn', body: { gatewayTxnId: 'TXN1', pnr: 'BD1234', outcome: 'SUCCESS' } },
    { method: 'GET', path: '/api/test-error' },
  ];

  for (const rt of gatedRoutes) {
    const res = await app.request(
      `http://localhost:8787${rt.path}`,
      {
        method: rt.method,
        headers: {
          'Content-Type': 'application/json',
          Origin: 'https://raildemo.example.com',
        },
        body: rt.body ? JSON.stringify(rt.body) : undefined,
      },
      prodEnv
    );
    const json = (await res.json().catch(() => ({}))) as any;
    const acao = res.headers.get('access-control-allow-origin');
    assert(
      res.status === 404 && json.code === 'DEMO_MODE_DISABLED' && acao === 'https://raildemo.example.com',
      `DEMO_MODE=false: ${rt.method} ${rt.path} returns 404 DEMO_MODE_DISABLED with CORS (${acao})`
    );
  }

  console.log(`\nRESULTS: ${passed} PASSED | ${failed} FAILED`);
  process.exit(failed > 0 ? 1 : 0);
}

run();
