import { app } from '../services/edge-api/src/index';
import { signAuthToken, getAuthSecret } from '../services/edge-api/src/auth-token';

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

const env = {
  DEMO_MODE: 'true',
  ENVIRONMENT: 'test',
  CORS_ORIGINS: 'http://localhost:3000',
  AUTH_SECRET: 'test-rbac-secret-32-chars-minimum-ok',
} as any;

async function getToken(role: string): Promise<string> {
  const res = await app.request(
    'http://localhost:8787/api/auth/demo-login',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ role }),
    },
    env
  );
  const data = (await res.json()) as any;
  return data.token;
}

async function run() {
  console.log('================================================================');
  console.log('1.5a RBAC TOKEN MATRIX, SCOPE & FORGED-HEADER SECURITY TESTS');
  console.log('================================================================\n');

  const roles = [
    'PASSENGER',
    'SUPER_ADMIN',
    'SYSTEM_ADMIN',
    'ZONE_ADMIN',
    'STATION_ADMIN',
    'TICKET_COUNTER',
    'TICKET_CHECKER',
    'FINANCE_AUDITOR',
  ] as const;

  const tokens: Record<string, string> = {};
  for (const r of roles) {
    tokens[r] = await getToken(r);
    assert(Boolean(tokens[r] && tokens[r].split('.').length === 3), `Issued 3-part JWT for ${r}`);
  }

  // 1. Forged X-Staff-Role without token -> 401
  const noTokenRes = await app.request(
    'http://localhost:8787/api/admin/traffic',
    { method: 'GET', headers: { 'X-Staff-Role': 'SUPER_ADMIN' } },
    env
  );
  assert(noTokenRes.status === 401, `Forged X-Staff-Role without token rejected with 401 (got ${noTokenRes.status})`);

  // 2. Forged X-Staff-Role: SUPER_ADMIN with PASSENGER token -> 403
  const forgedWithPassengerToken = await app.request(
    'http://localhost:8787/api/admin/traffic',
    {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${tokens.PASSENGER}`,
        'X-Staff-Role': 'SUPER_ADMIN',
      },
    },
    env
  );
  assert(
    forgedWithPassengerToken.status === 403,
    `Forged X-Staff-Role with PASSENGER token rejected with 403 (got ${forgedWithPassengerToken.status})`
  );

  // 3. Tampered token -> 401
  const parts = tokens.SUPER_ADMIN.split('.');
  const tampered = `${parts[0]}.${parts[1]}.tamperedSig123`;
  const tamperedRes = await app.request(
    'http://localhost:8787/api/admin/refunds',
    { method: 'GET', headers: { Authorization: `Bearer ${tampered}` } },
    env
  );
  assert(tamperedRes.status === 401, `Tampered token rejected with 401 (got ${tamperedRes.status})`);

  // 4. Expired token -> 401
  const expiredToken = await signAuthToken(
    { sub: 'staff_superadmin_01', role: 'SUPER_ADMIN' },
    getAuthSecret(env),
    -60
  );
  const expiredRes = await app.request(
    'http://localhost:8787/api/admin/refunds',
    { method: 'GET', headers: { Authorization: `Bearer ${expiredToken}` } },
    env
  );
  assert(expiredRes.status === 401, `Expired token rejected with 401 (got ${expiredRes.status})`);

  // 5. Role x Route Matrix
  const matrix: Array<{
    method: string;
    path: string;
    body?: any;
    allowed: string[];
    expectedOkStatus?: number;
  }> = [
    { method: 'GET', path: '/api/admin/traffic', allowed: ['SUPER_ADMIN', 'SYSTEM_ADMIN'] },
    {
      method: 'POST',
      path: '/api/admin/traffic/throttle',
      body: { manualThrottleMode: 'NORMAL', admissionRatePerSec: 1200 },
      allowed: ['SUPER_ADMIN', 'SYSTEM_ADMIN'],
    },
    { method: 'GET', path: '/api/admin/refunds', allowed: ['SUPER_ADMIN', 'SYSTEM_ADMIN', 'ZONE_ADMIN', 'FINANCE_AUDITOR'] },
    {
      method: 'GET',
      path: '/api/admin/audit-logs',
      allowed: ['SUPER_ADMIN', 'SYSTEM_ADMIN', 'ZONE_ADMIN', 'STATION_ADMIN', 'FINANCE_AUDITOR'],
    },
    {
      method: 'GET',
      path: '/api/admin/staff',
      allowed: ['SUPER_ADMIN', 'SYSTEM_ADMIN', 'ZONE_ADMIN', 'STATION_ADMIN', 'FINANCE_AUDITOR'],
    },
    { method: 'POST', path: '/api/admin/reset-demo', allowed: ['SUPER_ADMIN'] },
    {
      method: 'GET',
      path: '/api/inspector/manifest',
      allowed: ['TICKET_CHECKER', 'SUPER_ADMIN', 'SYSTEM_ADMIN', 'STATION_ADMIN'],
    },
    {
      method: 'POST',
      path: '/api/inspector/scan',
      body: { pnr: 'NONEXISTENT' },
      allowed: ['TICKET_CHECKER', 'SUPER_ADMIN', 'SYSTEM_ADMIN', 'STATION_ADMIN'],
      expectedOkStatus: 404,
    },
    {
      method: 'POST',
      path: '/api/media/upload',
      body: { filename: 'x.svg' },
      allowed: ['SUPER_ADMIN', 'SYSTEM_ADMIN'],
      expectedOkStatus: 501, // R2 not bound -> 501 after RBAC passes
    },
    { method: 'GET', path: '/api/user/tickets', allowed: [...roles] },
    { method: 'GET', path: '/api/user/wallet', allowed: [...roles] },
    { method: 'GET', path: '/api/user/inbox', allowed: [...roles] },
  ];

  for (const route of matrix) {
    for (const role of roles) {
      const res = await app.request(
        `http://localhost:8787${route.path}`,
        {
          method: route.method,
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${tokens[role]}`,
          },
          body: route.body ? JSON.stringify(route.body) : undefined,
        },
        env
      );
      const shouldAllow = route.allowed.includes(role);
      const okStatus = route.expectedOkStatus || 200;
      if (shouldAllow) {
        assert(res.status === okStatus, `${role} ALLOWED ${route.method} ${route.path} -> ${okStatus} (got ${res.status})`);
      } else {
        assert(res.status === 403, `${role} DENIED ${route.method} ${route.path} -> 403 (got ${res.status})`);
      }
    }
  }

  // 6. Scope checks
  const zoneStaffRes = await app.request(
    'http://localhost:8787/api/admin/staff',
    { method: 'GET', headers: { Authorization: `Bearer ${tokens.ZONE_ADMIN}` } },
    env
  );
  const zoneStaff = (await zoneStaffRes.json()) as any[];
  assert(
    zoneStaff.every((s) => s.assignedZone === 'EAST' || s.assignedZone === 'ALL'),
    `ZONE_ADMIN (EAST) staff list scoped to EAST/ALL`
  );

  const otherUserRes = await app.request(
    'http://localhost:8787/api/auth/user/usr_other_999',
    { method: 'GET', headers: { Authorization: `Bearer ${tokens.PASSENGER}` } },
    env
  );
  assert(otherUserRes.status === 403, `PASSENGER cannot read another user's profile -> 403 (got ${otherUserRes.status})`);

  console.log(`\nRESULTS: ${passed} PASSED | ${failed} FAILED`);
  if (failed > 0) process.exit(1);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
