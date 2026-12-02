import { getApiBaseUrl } from '../packages/core-rules/src/api-config';

async function main() {
  console.log('================================================================');
  console.log('RAIL TICKET BANGLADESH — ENVIRONMENT & API DOCTOR');
  console.log('================================================================\n');

  let passed = 0;
  let failed = 0;

  function check(ok: boolean, label: string, detail?: string) {
    if (ok) {
      console.log(`[PASS] ${label}${detail ? ` (${detail})` : ''}`);
      passed++;
    } else {
      console.error(`[FAIL] ${label}${detail ? ` (${detail})` : ''}`);
      failed++;
    }
  }

  // 1. Env & Centralized Config
  let apiBase = '';
  try {
    apiBase = getApiBaseUrl(process.env.VITE_API_URL);
    check(true, 'Centralized API Base URL valid', apiBase);
  } catch (err: any) {
    check(false, 'Centralized API Base URL valid', err.message);
    process.exit(1);
  }

  // 2. API Reachable
  try {
    const health = await fetch(`${apiBase}/health`);
    const body = (await health.json()) as any;
    check(health.ok && body.status === 'healthy', 'API /health reachable', `${health.status} ${body.version || ''}`);
  } catch (err: any) {
    check(false, 'API /health reachable', err.message);
  }

  // 3. DB Seeded (Stations & Trains)
  try {
    const stRes = await fetch(`${apiBase}/stations`);
    const stations = (await stRes.json()) as any[];
    check(stRes.ok && Array.isArray(stations) && stations.length >= 30, 'Stations seeded', `${stations.length} stations`);

    const tomorrow = new Date(Date.now() + 86400000).toISOString().split('T')[0];
    const srRes = await fetch(`${apiBase}/trains/search?from=dhaka-kamalapur&to=chattogram&date=${tomorrow}`);
    const trains = (await srRes.json()) as any[];
    check(srRes.ok && Array.isArray(trains) && trains.length >= 40, 'Trains search seeded', `${trains.length} trains`);
  } catch (err: any) {
    check(false, 'Database seeded check', err.message);
  }

  // 4. CORS OK on Preflight, 404, and 500
  try {
    const optRes = await fetch(`${apiBase}/trains/search`, {
      method: 'OPTIONS',
      headers: {
        Origin: 'http://127.0.0.1:5173',
        'Access-Control-Request-Method': 'GET',
        'Access-Control-Request-Headers': 'Authorization,Content-Type,X-Staff-Role,X-Bypass-Window',
      },
    });
    const acah = optRes.headers.get('access-control-allow-headers') || '';
    check(optRes.status === 204 && acah.includes('X-Bypass-Window'), 'CORS Preflight (OPTIONS) OK', acah);

    const notFoundRes = await fetch(`${apiBase}/__doctor_404__`, {
      headers: { Origin: 'http://127.0.0.1:5173' },
    });
    const nfJson = (await notFoundRes.json()) as any;
    check(
      notFoundRes.status === 404 &&
        notFoundRes.headers.get('access-control-allow-origin') === '*' &&
        Boolean(nfJson.code && nfJson.message_bn && nfJson.message_en),
      '404 JSON + CORS headers OK',
      nfJson.code
    );

    const errRes = await fetch(`${apiBase}/test-error`, {
      headers: { Origin: 'http://127.0.0.1:5173' },
    });
    const errJson = (await errRes.json()) as any;
    check(
      errRes.status === 500 &&
        errRes.headers.get('access-control-allow-origin') === '*' &&
        Boolean(errJson.code && errJson.message_bn && errJson.message_en),
      '500 JSON + CORS headers OK',
      errJson.code
    );
  } catch (err: any) {
    check(false, 'CORS headers check', err.message);
  }

  console.log(`\nRESULTS: ${passed} PASSED | ${failed} FAILED`);
  process.exit(failed > 0 ? 1 : 0);
}

main();
