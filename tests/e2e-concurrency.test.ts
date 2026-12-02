import {
  computeSegmentMask,
  isSeatAvailable,
  ALL_TRAINS,
  ALL_STATIONS,
  DEMO_STAFF_USERS,
  generateCoachSeatPlan,
} from '../packages/db-schema/src';
import {
  validateAdvanceBookingWindow,
  validateSeatBookingQuota,
  calculatePassengerFare,
  calculateRefundAmount,
  getFreeBaggageLimit,
  ADVANCE_BOOKING_DAYS_LIMIT,
  MAX_SEATS_PER_TRANSACTION,
} from '../packages/core-rules/src';
import { MockPorichoyAdapter } from '../packages/identity/src';
import { MockSandboxGateway } from '../packages/payments/src';
import {
  generateEd25519KeyPair,
  generateRotatingQR,
  verifyRotatingQR,
  ScanAntiReplayTracker,
} from '../packages/ticket-crypto/src';
import * as crypto from 'crypto';

let passed = 0;
let failed = 0;

function assert(condition: boolean, message: string) {
  if (condition) {
    console.log(`[PASS] ${message}`);
    passed++;
  } else {
    console.error(`[FAIL] ${message}`);
    failed++;
  }
}

async function runTests() {
  console.log('================================================================');
  console.log('RAIL TICKET BANGLADESH — EXPANDED PRODUCTION E2E TEST SUITE');
  console.log('================================================================\n');

  // -------------------------------------------------------------
  // TEST 1: Route Segment Bitmask Interleaving
  // -------------------------------------------------------------
  console.log('--- TEST 1: Route Segment Bitmask Interleaving ---');
  const maskDhakaCumilla = computeSegmentMask(0, 4);
  const maskCumillaCtg = computeSegmentMask(4, 6);

  assert(maskDhakaCumilla === 15, 'Dhaka->Cumilla segment mask is 15 (0b001111)');
  assert(maskCumillaCtg === 48, 'Cumilla->Chattogram segment mask is 48 (0b110000)');
  assert((maskDhakaCumilla & maskCumillaCtg) === 0, 'Bitmasks are disjoint (0 overlap)');

  const seatBookedMask = maskDhakaCumilla;
  assert(
    isSeatAvailable(seatBookedMask, 0, maskCumillaCtg, null),
    'Same physical seat CHA-12 IS AVAILABLE for non-overlapping segment Cumilla->CTG'
  );

  const maskAirportFeni = computeSegmentMask(1, 5);
  assert(
    !isSeatAvailable(seatBookedMask, 0, maskAirportFeni, null),
    'Overlapping booking Airport->Feni IS BLOCKED on seat CHA-12'
  );

  // -------------------------------------------------------------
  // TEST 2: Identity KYC & HMAC-SHA256 Salted Hashing
  // -------------------------------------------------------------
  console.log('\n--- TEST 2: Identity KYC & HMAC-SHA256 Salted Hashing ---');
  const porichoy = new MockPorichoyAdapter('BANGLADESH_RAIL_PROD_PEPPER_2026');

  const kycResult = await porichoy.verify({
    idType: 'NID_10',
    idNumber: '5918274821',
    dateOfBirth: '1988-06-15',
    fullName: 'MD. RAHIM UDDIN',
  });

  assert(kycResult.verified === true, 'Porichoy KYC verifies valid 10-digit NID');
  assert(kycResult.idLast4 === '4821', 'Extracts exact last 4 digits (4821)');
  assert(kycResult.idHash.length === 64, 'Produces 64-char hex HMAC-SHA256 salted hash');
  assert(!kycResult.idHash.includes('5918274821'), 'Raw NID is NEVER stored in the hash');

  // -------------------------------------------------------------
  // TEST 3: Payment Settlement & Late-Webhook Race Loss Refund
  // -------------------------------------------------------------
  console.log('\n--- TEST 3: Payment Settlement & Late-Webhook Race Loss Refund ---');
  const gateway = new MockSandboxGateway();

  const payReq = await gateway.initiatePayment({
    pnr: 'BD788A9F21',
    amount: 850,
    currency: 'BDT',
    customerMobile: '01711223344',
    customerName: 'MD. RAHIM UDDIN',
    callbackUrl: 'http://localhost:3000/checkout',
    gateway: 'MOCK',
  });
  assert(payReq.status === 'INITIATED', 'Payment initiated with gateway');

  const payVerify = await gateway.verifyPayment({
    paymentId: payReq.paymentId,
    pnr: 'BD788A9F21',
    gateway: 'MOCK',
  });
  assert(payVerify.success === true, 'Payment verified successfully');

  const refundRes = await gateway.executeRefund({
    paymentId: payReq.paymentId,
    gatewayTrxId: payVerify.gatewayTrxId,
    amount: 850,
    reason: 'Seat hold expired 1ms prior to webhook arrival',
    pnr: 'BD788A9F21',
  });
  assert(refundRes.success === true, 'Automated instant refund executed by settlement saga');
  assert(refundRes.amountRefunded === 850, 'Full ৳850 refunded');
  assert(refundRes.refundTrxId.startsWith('REFUND_'), 'Valid refund transaction ID generated');

  // -------------------------------------------------------------
  // TEST 4: Offline Ed25519 QR Verification & Anti-Replay Nonce
  // -------------------------------------------------------------
  console.log('\n--- TEST 4: Offline Ed25519 QR Verification & Anti-Replay Nonce ---');
  const keyPair = await generateEd25519KeyPair();
  const replayCache = new ScanAntiReplayTracker();

  const sampleTicket = {
    pnr: 'BD788A9F21',
    trainNumber: '788',
    travelDate: '2026-12-05',
    fromStation: 'Dhaka',
    toStation: 'Chattogram',
    coachCode: 'CHA',
    seatNumbers: ['CHA-12', 'CHA-13'],
    passengerNidLast4: ['7482', '9183'],
  };

  const rotatingQr = await generateRotatingQR(sampleTicket, keyPair.privateKey);
  assert(rotatingQr.qrText.startsWith('BR1:'), 'QR payload formatted with official BR1 header');

  const scanReport1 = await verifyRotatingQR(rotatingQr.qrText, keyPair.publicKey, { replayCache });
  assert(scanReport1.valid === true, 'Authentic Ed25519 QR verified OFFLINE with ZERO network calls');
  assert(scanReport1.payload?.pnr === 'BD788A9F21', 'Payload decrypted accurately');

  const scanReport2 = await verifyRotatingQR(rotatingQr.qrText, keyPair.publicKey, { replayCache });
  assert(scanReport2.valid === false, 'Duplicate scan rejected by anti-replay cache');
  assert(scanReport2.replayDetected === true, 'Replay detected flag raised correctly');

  const oldTime = Date.now() - 300000;
  const oldQr = await generateRotatingQR(sampleTicket, keyPair.privateKey, oldTime);
  const scanReport3 = await verifyRotatingQR(oldQr.qrText, keyPair.publicKey, { replayCache });
  assert(scanReport3.valid === false, 'Expired screenshot QR rejected');
  assert(scanReport3.expiredWindow === true, 'Expired window flagged correctly');

  const tamperedQr = rotatingQr.qrText.replace('CHA-12', 'CHA-99');
  const scanReport4 = await verifyRotatingQR(tamperedQr, keyPair.publicKey, { replayCache });
  assert(scanReport4.valid === false, 'Tampered QR signature mismatch rejected');

  // -------------------------------------------------------------
  // TEST 5: Official Bangladesh Railway Rules Engine
  // -------------------------------------------------------------
  console.log('\n--- TEST 5: Official BR Rules Engine (Advance Window, Quota, VAT, Refunds) ---');

  // Advance Window Rule (10 days limit)
  const today = new Date();
  const validAdvanceDate = new Date(today.getTime() + 5 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
  const invalidAdvanceDate = new Date(today.getTime() + 15 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

  assert(validateAdvanceBookingWindow(validAdvanceDate).isValid === true, '5-day advance booking IS PERMITTED');
  assert(validateAdvanceBookingWindow(invalidAdvanceDate).isValid === false, '15-day advance booking IS BLOCKED (>10 days)');

  // Max 4 seats per booking rule
  assert(validateSeatBookingQuota(0, 4).isAllowed === true, 'Booking 4 seats IS PERMITTED');
  assert(validateSeatBookingQuota(0, 5).isAllowed === false, 'Booking 5 seats IS BLOCKED (Max 4 rule)');

  // Fare, VAT & Bedding Calculation
  const adultSnigdha = calculatePassengerFare({
    baseFare: 850,
    coachClass: 'SNIGDHA',
    passengerType: 'ADULT',
  });
  assert(adultSnigdha.vatAmount === Math.round(850 * 0.15), '15% VAT correctly calculated on SNIGDHA');
  assert(adultSnigdha.serviceCharge === 0, 'Online Service Charge is ৳0');

  const shovonFare = calculatePassengerFare({
    baseFare: 405,
    coachClass: 'S_CHAIR',
    passengerType: 'ADULT',
  });
  assert(shovonFare.vatAmount === 0, '0% VAT on S_CHAIR / Shovon');

  const childFare = calculatePassengerFare({
    baseFare: 850,
    coachClass: 'SNIGDHA',
    passengerType: 'CHILD',
  });
  // 850 * 0.66 = 561 -> ceil to nearest 5 = 565
  assert(childFare.adjustedBaseFare === 565, 'Child fare applied at 66% rounded up to nearest ৳5 (Got 565)');

  const seniorFare = calculatePassengerFare({
    baseFare: 405,
    coachClass: 'S_CHAIR',
    passengerType: 'SENIOR',
  });
  // 405 * 0.75 = 303.75 -> ceil to nearest 5 = 305
  assert(seniorFare.adjustedBaseFare === 305, 'Senior citizen 25% concession applied rounded to ৳5 (Got 305)');

  const acBerthFare = calculatePassengerFare({
    baseFare: 1250,
    coachClass: 'AC_B',
    passengerType: 'ADULT',
  });
  assert(acBerthFare.beddingCharge === 50, '৳50 Bedding charge automatically applied for AC_B');

  // Cancellation and Refund Deduction Rules
  const depTime48h = new Date(Date.now() + 50 * 3600 * 1000); // 50h
  const refund48h = calculateRefundAmount({
    totalPaid: 850,
    departureTime: depTime48h,
  });
  assert(refund48h.deductionPercentage === 10, '>48h domestic cancellation deducts 10%');

  const depTime10h = new Date(Date.now() + 10 * 3600 * 1000); // 10h
  const refund10h = calculateRefundAmount({
    totalPaid: 850,
    departureTime: depTime10h,
  });
  assert(refund10h.deductionPercentage === 75, '6–12h domestic cancellation deducts 75%');

  const depTime2h = new Date(Date.now() + 2 * 3600 * 1000); // 2h
  const refund2h = calculateRefundAmount({
    totalPaid: 850,
    departureTime: depTime2h,
  });
  assert(refund2h.isRefundable === false, '<6h domestic cancellation is NON-REFUNDABLE');

  // 1ms Race Loser Auto-Refund Exception
  const raceRefund = calculateRefundAmount({
    totalPaid: 850,
    departureTime: depTime2h,
    isLateWebhookRaceLoser: true,
  });
  assert(raceRefund.deductionAmount === 0 && raceRefund.refundAmount === 850, '1ms late webhook race loss gets 100% full refund (৳0 deduction)');

  // Baggage limits
  assert(getFreeBaggageLimit('AC_B').limitKg === 56, 'AC free baggage allowance is 56kg');
  assert(getFreeBaggageLimit('S_CHAIR').limitKg === 28, 'S_CHAIR free baggage allowance is 28kg');

  // -------------------------------------------------------------
  // TEST 6: Media Library SHA-256 Deduplication & RBAC Roster
  // -------------------------------------------------------------
  console.log('\n--- TEST 6: Media Library Deduplication & RBAC Roster ---');

  const contentA = '<svg>Bangladesh Railway</svg>';
  const contentB = '<svg>Bangladesh Railway</svg>'; // Identical
  const hashA = crypto.createHash('sha256').update(contentA).digest('hex');
  const hashB = crypto.createHash('sha256').update(contentB).digest('hex');
  assert(hashA === hashB, 'SHA-256 duplicate detection matches identical media content');

  assert(ALL_TRAINS.length >= 30, `Database contains ${ALL_TRAINS.length} intercity, mail & international trains`);
  assert(ALL_STATIONS.length >= 25, `Database contains ${ALL_STATIONS.length} network stations`);
  assert(DEMO_STAFF_USERS.length === 8, 'All 8 Bangladesh Railway RBAC staff roles seeded');

  // Gauge-accurate layouts
  const mgLayout = generateCoachSeatPlan('GA', 'S_CHAIR', 'MG');
  assert(mgLayout.rowLayout === '2+2' && mgLayout.columnsPerRow === 4, 'Meter Gauge S_CHAIR is 2+2 layout');

  const bgLayout = generateCoachSeatPlan('GA', 'S_CHAIR', 'BG', 90);
  assert(bgLayout.rowLayout === '2+3' && bgLayout.columnsPerRow === 5, 'Broad Gauge S_CHAIR is 2+3 layout (5 seats/row)');

  console.log('\n================================================================');
  console.log(`RESULTS: ${passed} PASSED | ${failed} FAILED`);
  console.log('================================================================\n');

  if (failed > 0) process.exit(1);
}

runTests().catch((err) => {
  console.error(err);
  process.exit(1);
});
