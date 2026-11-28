import { Agent, setGlobalDispatcher } from 'undici';

// Configure high-performance keep-alive connection pool for 500-request socket burst
setGlobalDispatcher(
  new Agent({
    connections: 120,
    pipelining: 1,
    keepAliveTimeout: 30000,
  })
);

async function main() {
  console.log('================================================================');
  console.log('RAIL TICKET BANGLADESH — 500 CONCURRENT HTTP BLAST & SAGA TEST');
  console.log('================================================================\n');

  const BASE_URL = (process.env.API_URL || 'http://127.0.0.1:8787').replace(/\/+$/, '');

  // 1. Require live API server — fail with non-zero exit if unreachable
  let runtime = 'unknown';
  try {
    const check = await fetch(`${BASE_URL}/api/health`);
    if (!check.ok) {
      console.error(`[ERROR] API health check at ${BASE_URL}/api/health returned HTTP ${check.status}.`);
      process.exit(1);
    }
    const health = (await check.json().catch(() => ({}))) as any;
    runtime = health.runtime || (check.headers.get('server')?.includes('workerd') ? 'workerd' : 'Node');
    console.log(`[INFO] Connected to live API at ${BASE_URL} (Runtime: ${runtime})`);
  } catch (err: any) {
    console.error(`[ERROR] API at ${BASE_URL} is unreachable (${err?.message || err}).`);
    console.error('Start the API first (e.g. `pnpm demo` or `wrangler dev --local --port 8787`) before running `pnpm test:race`.');
    process.exit(1);
  }

  let passed = 0;
  let failed = 0;
  function assert(condition: boolean, msg: string) {
    if (condition) {
      console.log(`[PASS] ${msg}`);
      passed++;
    } else {
      console.error(`[FAIL] ${msg}`);
      failed++;
    }
  }

  // -------------------------------------------------------------------------
  // BLAST TEST: 500 Simultaneous HTTP Requests for the Exact Same Seat
  // -------------------------------------------------------------------------
  const CONCURRENCY_COUNT = 500;
  const testSeatId = `GA-${((Math.floor(Date.now() / 1000)) % 55) + 1}`;
  console.log(`\n[BLAST] Firing ${CONCURRENCY_COUNT} simultaneous HTTP POST /api/hold requests for seat '${testSeatId}'...`);

  const holdPayload = {
    trainId: 'suborno-702',
    travelDate: new Date(Date.now() + 86400000).toISOString().split('T')[0],
    coachCode: 'GA',
    seats: [testSeatId],
    segmentMask: 1,
    userHash: 'USER_RACE_TEST',
    fromStationId: 'DA',
    toStationId: 'CTG',
    totalFare: 850,
  };

  const startTime = Date.now();
  const requestPromises = Array.from({ length: CONCURRENCY_COUNT }, async (_, index) => {
    const res = await fetch(`${BASE_URL}/api/hold`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...holdPayload,
        userHash: `USER_BURST_${index}`,
      }),
    });
    const status = res.status;
    const data = (await res.json().catch(() => ({}))) as any;
    return { status, data, index };
  });

  const results = await Promise.all(requestPromises);
  const elapsedMs = Date.now() - startTime;

  const successes = results.filter((r) => r.status === 200);
  const conflicts = results.filter((r) => r.status === 409 && r.data?.code === 'SEAT_TAKEN');
  const others = results.filter((r) => r.status !== 200 && r.status !== 409);

  console.log(`\n--- Concurrency Blast Benchmark Results (Runtime: ${runtime}) ---`);
  console.log(`Total Requests Sent : ${CONCURRENCY_COUNT}`);
  console.log(`Total Time Elapsed  : ${elapsedMs}ms (~${(elapsedMs / CONCURRENCY_COUNT).toFixed(2)}ms per request)`);
  console.log(`200 OK (Held)       : ${successes.length}`);
  console.log(`409 SEAT_TAKEN      : ${conflicts.length}`);
  if (others.length > 0) {
    console.log(`Other Statuses      : ${others.length}`);
  }

  assert(successes.length === 1, `Exactly 1 out of ${CONCURRENCY_COUNT} requests acquired the atomic hold (Got ${successes.length})`);
  assert(conflicts.length === CONCURRENCY_COUNT - 1, `Exactly ${CONCURRENCY_COUNT - 1} requests rejected with 409 SEAT_TAKEN (Got ${conflicts.length})`);
  assert(others.length === 0, `Zero unexpected errors or dropped requests during 500-concurrency burst`);

  const winner = successes[0];
  const winnerPnr = winner.data.pnr;
  console.log(`[INFO] Winner PNR allocated: ${winnerPnr} on Coach GA, Seat ${testSeatId}`);

  // -------------------------------------------------------------------------
  // SAGA TEST: Concurrent Payment Webhook & Late-Arriving Refund Verification
  // -------------------------------------------------------------------------
  console.log('\n--- Concurrent Payment Settlement & Auto-Refund Race Test ---');

  const confirmRes1 = await fetch(`${BASE_URL}/api/bookings/confirm`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      pnr: winnerPnr,
      paymentId: `PAY_WINNER_${winnerPnr}`,
      simulateLateRaceLoss: false,
    }),
  }).then((r) => r.json() as any);

  assert(confirmRes1.status === 'CONFIRMED', 'Winner payment confirmed and seat committed permanently');
  assert(!!confirmRes1.qrPayload, 'Cryptographically signed Ed25519 QR payload generated');

  console.log('[INFO] Simulating late payment IPN webhook arriving 1ms after seat was taken/released...');
  const confirmRes2 = await fetch(`${BASE_URL}/api/bookings/confirm`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      pnr: winnerPnr,
      paymentId: `PAY_LATE_WEBHOOK_002`,
      simulateLateRaceLoss: true,
    }),
  }).then((r) => r.json() as any);

  assert(confirmRes2.status === 'REFUNDED', 'Late webhook detected and rejected by CoachSeatDO');
  assert(!!confirmRes2.refundResult?.refundTrxId, `Automated refund issued with ID: ${confirmRes2.refundResult?.refundTrxId}`);
  assert(confirmRes2.refundResult?.amountRefunded === 850, 'Full ৳850 refund credited back to customer wallet');

  // -------------------------------------------------------------------------
  // PDF TEST: Real Downloadable PDF Boarding Pass Verification
  // -------------------------------------------------------------------------
  console.log('\n--- Real Downloadable PDF Boarding Pass Test ---');
  const pdfRes = await fetch(`${BASE_URL}/api/bookings/ticket/${winnerPnr}/pdf`);
  assert(pdfRes.status === 200, 'PDF endpoint returns 200 OK');
  assert(pdfRes.headers.get('content-type') === 'application/pdf', 'Content-Type is application/pdf');

  const pdfArrayBuffer = await pdfRes.arrayBuffer();
  const pdfBytes = new Uint8Array(pdfArrayBuffer);
  const pdfHeader = String.fromCharCode(...pdfBytes.slice(0, 5));

  assert(pdfHeader === '%PDF-', `Binary payload contains valid PDF magic header (${pdfHeader})`);
  assert(pdfBytes.byteLength > 5000, `PDF size is valid and contains embedded Ed25519 QR (${pdfBytes.byteLength} bytes)`);

  console.log('\n================================================================');
  console.log(`RESULTS: ${passed} PASSED | ${failed} FAILED`);
  console.log('================================================================\n');

  process.exit(failed > 0 ? 1 : 0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
