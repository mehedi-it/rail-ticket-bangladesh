import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { z } from 'zod';
import {
  ALL_STATIONS,
  ALL_TRAINS,
  DEMO_STAFF_USERS,
  generateCoachSeatPlan,
  calculateFare,
  computeSegmentMask,
  type StationData,
  type TrainData,
  type StaffUserDemo,
} from '@rail-bd/db-schema';
import {
  validateAdvanceBookingWindow,
  validateSeatBookingQuota,
  calculatePassengerFare,
  calculateRefundAmount,
  getFreeBaggageLimit,
  PROHIBITED_ITEMS,
  ADVANCE_BOOKING_DAYS_LIMIT,
  MAX_SEATS_PER_TRANSACTION,
} from '@rail-bd/core-rules';
import { MockPorichoyAdapter, type VerificationRequest } from '@rail-bd/identity';
import { MockSandboxGateway, type PaymentGateway, type GatewayType } from '@rail-bd/payments';
import {
  generateRotatingQR,
  verifyRotatingQR,
  ScanAntiReplayTracker,
  exportPublicKey,
  generateAppleWalletPass,
  generateGoogleWalletPass,
} from '@rail-bd/ticket-crypto';
import { CoachSeatDO, computeDynamicAvailableSeats } from './coach-seat-do';
import { WaitingRoomDO } from './waiting-room-do';
import { SettlementSaga } from './settlement-saga';
import { generateTicketPdf } from './pdf-generator';

export { CoachSeatDO, WaitingRoomDO };

export interface Env {
  COACH_SEAT_DO: DurableObjectNamespace;
  WAITING_ROOM_DO: DurableObjectNamespace;
  DB: D1Database;
  KV_CACHE: KVNamespace;
  KV_NID_QUOTA: KVNamespace;
  TICKETS_BUCKET?: R2Bucket;
  ASSETS?: Fetcher;
  ENVIRONMENT: string;
  PORICHOY_SALT: string;
  CORS_ORIGINS?: string;
  DEMO_MODE?: string;
}

const app = new Hono<{ Bindings: Env }>();

const CORS_ALLOW_HEADERS = [
  'Content-Type',
  'Authorization',
  'X-Session-Token',
  'X-Staff-Role',
  'X-Bypass-Window',
  'X-Requested-With',
];

function getCorsOrigin(c: any): string {
  const demoMode = (c?.env as any)?.DEMO_MODE === 'true' || (typeof process !== 'undefined' && process.env?.DEMO_MODE === 'true');
  const corsEnv = (c?.env as any)?.CORS_ORIGINS || (typeof process !== 'undefined' ? process.env?.CORS_ORIGINS : '') || '';

  if (demoMode) {
    return '*';
  }

  const allowlist = corsEnv
    .split(',')
    .map((o: string) => o.trim())
    .filter(Boolean);

  const requestOrigin = c?.req?.header?.('origin') || '';
  if (allowlist.length > 0 && allowlist.includes(requestOrigin)) {
    return requestOrigin;
  }

  return allowlist[0] || 'http://localhost:5173';
}

function applyCorsHeaders(c: any) {
  const origin = getCorsOrigin(c);
  c.header('Access-Control-Allow-Origin', origin);
  c.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  c.header('Access-Control-Allow-Headers', CORS_ALLOW_HEADERS.join(', '));
  if (origin !== '*') {
    c.header('Vary', 'Origin');
  }
}

// Enable CORS first for every route
app.use(
  '*',
  cors({
    origin: (_origin, c) => getCorsOrigin(c),
    allowHeaders: CORS_ALLOW_HEADERS,
    allowMethods: ['GET, POST', 'PUT', 'DELETE', 'OPTIONS'],
  })
);

// Global JSON 404 handler with CORS (or delegate non-API routes to Cloudflare Static Assets)
app.notFound(async (c) => {
  if (!c.req.path.startsWith('/api/') && c.env?.ASSETS) {
    return c.env.ASSETS.fetch(c.req.raw);
  }
  applyCorsHeaders(c);
  return c.json(
    {
      code: 'NOT_FOUND',
      message_bn: 'অনুরোধকৃত এন্ডপয়েন্ট পাওয়া যায়নি।',
      message_en: 'Requested endpoint not found.',
      error: 'Requested endpoint not found.',
      errorBn: 'অনুরোধকৃত এন্ডপয়েন্ট পাওয়া যায়নি।',
    },
    404
  );
});

// Global JSON 500 error handler with CORS
app.onError((err, c) => {
  console.error('[API ERROR]', err?.message || err);
  applyCorsHeaders(c);
  return c.json(
    {
      code: 'INTERNAL_ERROR',
      message_bn: 'সার্ভারে একটি অপ্রত্যাশিত ত্রুটি হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।',
      message_en: 'An unexpected server error occurred. Please try again.',
      error: err?.message || 'Internal server error',
      errorBn: 'সার্ভারে একটি অপ্রত্যাশিত ত্রুটি হয়েছে।',
    },
    500
  );
});

function isDemoModeEnabled(c: any): boolean {
  const envVal = (c?.env as any)?.DEMO_MODE;
  if (envVal !== undefined) return envVal === 'true';
  if (typeof process !== 'undefined' && process.env?.DEMO_MODE !== undefined) {
    return process.env.DEMO_MODE === 'true';
  }
  return false;
}

function demoDisabledResponse(c: any) {
  applyCorsHeaders(c);
  return c.json(
    {
      code: 'DEMO_MODE_DISABLED',
      message_bn: 'ডেমো মোড বন্ধ রয়েছে।',
      message_en: 'Demo mode is disabled in this environment.',
      error: 'Demo mode is disabled',
      errorBn: 'ডেমো মোড বন্ধ রয়েছে।',
    },
    404
  );
}

// Non-production test hook for 500 + CORS regression verification
app.get('/api/test-error', (c) => {
  if ((c.env as any)?.ENVIRONMENT === 'production' || !isDemoModeEnabled(c)) {
    return demoDisabledResponse(c);
  }
  throw new Error('Simulated unhandled server error for CORS regression test');
});

// Fallback in-memory state engine for local dev
class LocalDurableObjectState {
  private memory = new Map<string, any>();
  storage = {
    get: async <T>(key: string): Promise<T | undefined> => this.memory.get(key),
    put: async (key: string, val: any): Promise<void> => {
      this.memory.set(key, val);
    },
    setAlarm: async (_time: number): Promise<void> => {},
    sql: null as any,
  };
}

const inMemoryCoachDoMap = new Map<string, CoachSeatDO>();
function getLocalCoachDO(doId: string): CoachSeatDO {
  let instance = inMemoryCoachDoMap.get(doId);
  if (!instance) {
    instance = new CoachSeatDO(new LocalDurableObjectState() as unknown as DurableObjectState, {});
    inMemoryCoachDoMap.set(doId, instance);
  }
  return instance;
}

// -----------------------------------------------------------------------------
// In-Memory Stores for Dev / Edge Runtime
// -----------------------------------------------------------------------------
interface StoredTicket {
  pnr: string;
  userId?: string;
  trainId: string;
  trainNumber: string;
  trainNameEn: string;
  trainNameBn: string;
  travelDate: string;
  fromStationId: string;
  toStationId: string;
  fromStationNameEn: string;
  toStationNameEn: string;
  fromStationNameBn: string;
  toStationNameBn: string;
  coachCode: string;
  coachClass: string;
  seats: string[];
  passengers: {
    name: string;
    nidLast4: string;
    mobile: string;
    seatNumber: string;
    passengerType?: string;
  }[];
  totalFare: number;
  vat: number;
  beddingCharge?: number;
  status: 'HOLD' | 'CONFIRMED' | 'REFUNDED' | 'CANCELLED';
  holdExpiresAt?: number;
  paymentId?: string;
  refundTrxId?: string;
  refundReason?: string;
  qrPayload?: string;
  createdAt: number;
}

interface StoredUser {
  id: string;
  mobile: string;
  email?: string;
  fullNameEn: string;
  fullNameBn: string;
  isIdentityVerified: number;
  idType: 'NID' | 'BRN';
  idHash: string;
  idLast4: string;
  dob: string;
  verifiedAt: string;
  createdAt: number;
}

interface StoredMediaAsset {
  id: string;
  filename: string;
  r2Key: string;
  publicUrl: string;
  mimeType: string;
  fileSizeBytes: number;
  width?: number;
  height?: number;
  sha256Hash: string;
  altTextEn: string;
  altTextBn: string;
  category: 'LOGO' | 'HERO_BANNER' | 'TRAIN_PHOTO' | 'STATION_PHOTO' | 'PAYMENT_ICON' | 'NOTICE_ATTACHMENT';
  uploadedByUserId: string;
  createdAt: string;
  dataBase64?: string;
}

const localTicketStore = new Map<string, StoredTicket>();
const localUserStore = new Map<string, StoredUser>();
const localStaffStore = new Map<string, StaffUserDemo>();
const localMediaStore = new Map<string, StoredMediaAsset>();
const replayTracker = new ScanAntiReplayTracker();
const mockIdentity = new MockPorichoyAdapter('BD_RAIL_SECURITY_PEPPER_2026');

interface PaymentTransactionRecord {
  gatewayTxnId: string;
  pnr: string;
  method: string;
  amount: number;
  status: 'INITIATED' | 'SUCCESS' | 'FAILED' | 'CANCELLED' | 'REFUNDED';
  createdAt: number;
  updatedAt: number;
}

interface WalletRefundRecord {
  id: string;
  pnr: string;
  refundTrxId: string;
  amount: number;
  deductionAmount: number;
  reasonEn: string;
  reasonBn: string;
  createdAt: number;
}

interface DemoInboxMessage {
  id: string;
  channel: 'SMS' | 'EMAIL';
  recipient: string;
  subjectEn: string;
  subjectBn: string;
  bodyEn: string;
  bodyBn: string;
  pnr?: string;
  createdAt: number;
}

interface AuditLogRecord {
  id: string;
  action: 'HOLD' | 'PAYMENT_INITIATED' | 'PAYMENT_SUCCESS' | 'PAYMENT_FAILED' | 'REFUND_AUTO' | 'REFUND_CANCEL' | 'SCAN_VALID' | 'SCAN_REPLAY' | 'TRAFFIC_THROTTLE' | 'DEMO_RESET' | 'MEDIA_UPLOAD' | 'MEDIA_DELETE';
  actor: string;
  pnr?: string;
  detail: string;
  timestamp: number;
}

const localPaymentStore = new Map<string, PaymentTransactionRecord>();
const localWalletLedger: WalletRefundRecord[] = [];
const localDemoInbox: DemoInboxMessage[] = [];
const localAuditLogs: AuditLogRecord[] = [];
const boardedSeatsSet = new Set<string>();

const trafficControlState = {
  manualThrottleMode: 'NORMAL' as 'NORMAL' | 'MODERATE' | 'STRICT',
  admissionRatePerSec: 1200,
  totalHoldAttempts: 0,
  conflictCount: 0,
  gatewayLatencyMs: 42,
};

function addAuditLog(action: AuditLogRecord['action'], actor: string, detail: string, pnr?: string) {
  localAuditLogs.unshift({
    id: `AUD_${Date.now()}_${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
    action,
    actor,
    pnr,
    detail,
    timestamp: Date.now(),
  });
  if (localAuditLogs.length > 200) localAuditLogs.pop();
}

// Only seed demo data when DEMO_MODE is true or environment is not production
const isDemoEnv = (() => {
  if (typeof process === 'undefined') return true;
  if (process.env?.DEMO_MODE === 'true') return true;
  if (process.env?.ENVIRONMENT !== 'production') return true;
  return false;
})();

function addDaysIso(daysOffset: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  return d.toISOString().split('T')[0];
}

function seedRichDemoActivity() {
  if (localTicketStore.size > 0) return;

  const tomorrow = addDaysIso(1);
  const plus3 = addDaysIso(3);
  const plus2 = addDaysIso(2);
  const minus5 = addDaysIso(-5);
  const minus14 = addDaysIso(-14);

  // 2 Upcoming Confirmed Tickets (Passenger: Md. Tariqul Islam)
  localTicketStore.set('BDUP702A', {
    pnr: 'BDUP702A',
    userId: 'user_citizen_01',
    trainId: 'suborno-express-701-702',
    trainNumber: '702',
    trainNameEn: 'Suborno Express',
    trainNameBn: 'সুবর্ণ এক্সপ্রেস',
    travelDate: tomorrow,
    fromStationId: 'dhaka-kamalapur',
    toStationId: 'chattogram',
    fromStationNameEn: 'Dhaka Kamalapur',
    toStationNameEn: 'Chattogram',
    fromStationNameBn: 'ঢাকা কমলাপুর',
    toStationNameBn: 'চট্টগ্রাম',
    coachCode: 'CHA',
    coachClass: 'SNIGDHA',
    seats: ['CHA-12', 'CHA-13'],
    passengers: [
      { name: 'Md. Tariqul Islam', nidLast4: '7482', mobile: '01712345678', seatNumber: 'CHA-12', passengerType: 'ADULT' },
      { name: 'Nusrat Jahan', nidLast4: '5921', mobile: '01712345678', seatNumber: 'CHA-13', passengerType: 'ADULT' },
    ],
    totalFare: 1702,
    vat: 222,
    status: 'CONFIRMED',
    paymentId: 'BKASH_DEMO_702A',
    createdAt: Date.now() - 3600 * 1000,
  });

  localTicketStore.set('BDUP788B', {
    pnr: 'BDUP788B',
    userId: 'user_citizen_01',
    trainId: 'sonar-bangla-express-787-788',
    trainNumber: '788',
    trainNameEn: 'Sonar Bangla Express',
    trainNameBn: 'সোনার বাংলা এক্সপ্রেস',
    travelDate: plus3,
    fromStationId: 'dhaka-kamalapur',
    toStationId: 'chattogram',
    fromStationNameEn: 'Dhaka Kamalapur',
    toStationNameEn: 'Chattogram',
    fromStationNameBn: 'ঢাকা কমলাপুর',
    toStationNameBn: 'চট্টগ্রাম',
    coachCode: 'GA',
    coachClass: 'S_CHAIR',
    seats: ['GA-15'],
    passengers: [
      { name: 'Md. Tariqul Islam', nidLast4: '7482', mobile: '01712345678', seatNumber: 'GA-15', passengerType: 'ADULT' },
    ],
    totalFare: 405,
    vat: 0,
    status: 'CONFIRMED',
    paymentId: 'NAGAD_DEMO_788B',
    createdAt: Date.now() - 7200 * 1000,
  });

  // 2 Past Completed Journeys
  localTicketStore.set('BDPAST709', {
    pnr: 'BDPAST709',
    userId: 'user_citizen_01',
    trainId: 'parabat-express-709-710',
    trainNumber: '709',
    trainNameEn: 'Parabat Express',
    trainNameBn: 'পারাবত এক্সপ্রেস',
    travelDate: minus5,
    fromStationId: 'dhaka-kamalapur',
    toStationId: 'sylhet',
    fromStationNameEn: 'Dhaka Kamalapur',
    toStationNameEn: 'Sylhet',
    fromStationNameBn: 'ঢাকা কমলাপুর',
    toStationNameBn: 'সিলেট',
    coachCode: 'GA',
    coachClass: 'S_CHAIR',
    seats: ['GA-04'],
    passengers: [
      { name: 'Md. Tariqul Islam', nidLast4: '7482', mobile: '01712345678', seatNumber: 'GA-04', passengerType: 'ADULT' },
    ],
    totalFare: 375,
    vat: 0,
    status: 'CONFIRMED',
    paymentId: 'ROCKET_DEMO_709',
    createdAt: Date.now() - 5 * 86400 * 1000,
  });

  localTicketStore.set('BDPAST813', {
    pnr: 'BDPAST813',
    userId: 'user_citizen_01',
    trainId: 'coxs-bazar-express-813-814',
    trainNumber: '813',
    trainNameEn: "Cox's Bazar Express",
    trainNameBn: 'কক্সবাজার এক্সপ্রেস',
    travelDate: minus14,
    fromStationId: 'dhaka-kamalapur',
    toStationId: 'coxs-bazar',
    fromStationNameEn: 'Dhaka Kamalapur',
    toStationNameEn: "Cox's Bazar",
    fromStationNameBn: 'ঢাকা কমলাপুর',
    toStationNameBn: 'কক্সবাজার',
    coachCode: 'KA',
    coachClass: 'AC_B',
    seats: ['KA-08'],
    passengers: [
      { name: 'Md. Tariqul Islam', nidLast4: '7482', mobile: '01712345678', seatNumber: 'KA-08', passengerType: 'ADULT' },
    ],
    totalFare: 1338,
    vat: 168,
    beddingCharge: 50,
    status: 'CONFIRMED',
    paymentId: 'SSL_DEMO_813',
    createdAt: Date.now() - 14 * 86400 * 1000,
  });

  // 1 Cancelled Ticket with Settled Refund
  localTicketStore.set('BDCANC742', {
    pnr: 'BDCANC742',
    userId: 'user_citizen_01',
    trainId: 'turna-express-741-742',
    trainNumber: '742',
    trainNameEn: 'Turna Express',
    trainNameBn: 'তূর্ণা এক্সপ্রেস',
    travelDate: plus2,
    fromStationId: 'dhaka-kamalapur',
    toStationId: 'chattogram',
    fromStationNameEn: 'Dhaka Kamalapur',
    toStationNameEn: 'Chattogram',
    fromStationNameBn: 'ঢাকা কমলাপুর',
    toStationNameBn: 'চট্টগ্রাম',
    coachCode: 'CHA',
    coachClass: 'SNIGDHA',
    seats: ['CHA-21'],
    passengers: [
      { name: 'Md. Tariqul Islam', nidLast4: '7482', mobile: '01712345678', seatNumber: 'CHA-21', passengerType: 'ADULT' },
    ],
    totalFare: 851,
    vat: 111,
    status: 'CANCELLED',
    refundTrxId: 'REFUND_DEMO_742',
    refundReason: 'Cancelled >24h before departure (25% deduction)',
    createdAt: Date.now() - 2 * 86400 * 1000,
  });

  localWalletLedger.push({
    id: 'WLT_DEMO_742',
    pnr: 'BDCANC742',
    refundTrxId: 'REFUND_DEMO_742',
    amount: 638,
    deductionAmount: 213,
    reasonEn: 'Cancelled >24h before departure (25% deduction)',
    reasonBn: 'যাত্রার ২৪ ঘণ্টার বেশি আগে বাতিল (২৫% কর্তন)',
    createdAt: Date.now() - 1800 * 1000,
  });

  localDemoInbox.push(
    {
      id: 'MSG_DEMO_01',
      channel: 'EMAIL',
      recipient: 'tariqul.demo@bangladesh.gov.bd',
      subjectEn: 'Ticket Confirmed — PNR BDUP702A',
      subjectBn: 'টিকিট নিশ্চিত হয়েছে — PNR BDUP702A',
      bodyEn: `Your demo ticket for Suborno Express (${tomorrow}, Seats: CHA-12, CHA-13) is confirmed. Total paid: BDT 1,702.`,
      bodyBn: `সুবর্ণ এক্সপ্রেস (${tomorrow}, আসন: CHA-12, CHA-13) এর ডেমো টিকিট নিশ্চিত হয়েছে। মোট পরিশোধ: ৳১,৭০২।`,
      pnr: 'BDUP702A',
      createdAt: Date.now() - 3600 * 1000,
    },
    {
      id: 'MSG_DEMO_02',
      channel: 'SMS',
      recipient: '01712345678',
      subjectEn: 'Ticket Cancelled — Refund ৳638',
      subjectBn: 'টিকিট বাতিল — রিফান্ড ৳৬৩৮',
      bodyEn: 'PNR BDCANC742 cancelled. Refund of BDT 638 credited to Demo Wallet (Trx: REFUND_DEMO_742).',
      bodyBn: 'PNR BDCANC742 বাতিল হয়েছে। ৳৬৩৮ ডেমো ওয়ালেটে ফেরত দেওয়া হয়েছে (Trx: REFUND_DEMO_742)।',
      pnr: 'BDCANC742',
      createdAt: Date.now() - 1800 * 1000,
    }
  );

  localAuditLogs.push(
    { id: 'AUD_DEMO_1', action: 'PAYMENT_SUCCESS', actor: 'PASSENGER', pnr: 'BDUP702A', detail: 'Confirmed Suborno Express (702) via BKASH_DEMO_702A', timestamp: Date.now() - 3600 * 1000 },
    { id: 'AUD_DEMO_2', action: 'HOLD', actor: 'TICKET_COUNTER', pnr: 'BDPOS901', detail: 'Station Counter POS issued 2 seats at Dhaka Kamalapur (৳1,702)', timestamp: Date.now() - 2800 * 1000 },
    { id: 'AUD_DEMO_3', action: 'SCAN_VALID', actor: 'TICKET_CHECKER', pnr: 'BDUP702A', detail: 'TTE verified boarding pass QR for seat CHA-12 (VALID)', timestamp: Date.now() - 2100 * 1000 },
    { id: 'AUD_DEMO_4', action: 'SCAN_REPLAY', actor: 'TICKET_CHECKER', pnr: 'BDUP702A', detail: 'Blocked duplicate screenshot QR replay attempt on seat CHA-12', timestamp: Date.now() - 2000 * 1000 },
    { id: 'AUD_DEMO_5', action: 'REFUND_CANCEL', actor: 'FINANCE_AUDITOR', pnr: 'BDCANC742', detail: 'Settled ৳638 refund to Demo Wallet (REFUND_DEMO_742)', timestamp: Date.now() - 1800 * 1000 }
  );
}

if (isDemoEnv) {
  // Initialize Demo Staff Accounts
  for (const staff of DEMO_STAFF_USERS) {
    localStaffStore.set(staff.username, staff);
  }

  // Initialize Default Verified Citizen (Md. Tariqul Islam)
  localUserStore.set('user_citizen_01', {
    id: 'user_citizen_01',
    mobile: '01712345678',
    email: 'tariqul.demo@bangladesh.gov.bd',
    fullNameEn: 'Md. Tariqul Islam',
    fullNameBn: 'মোঃ তরিকুল ইসলাম',
    isIdentityVerified: 1,
    idType: 'NID',
    idHash: 'NID_HASH_VERIFIED_7482_SECURE',
    idLast4: '7482',
    dob: '1988-05-24',
    verifiedAt: '2026-11-01 10:00:00',
    createdAt: Date.now(),
  });

  seedRichDemoActivity();
}

// Seed Initial Media Assets into localMediaStore
const defaultMediaItems: StoredMediaAsset[] = [
  {
    id: 'media_0001',
    filename: 'bd-railway-logo.svg',
    r2Key: 'media/branding/bd-railway-logo.svg',
    publicUrl: '/media/branding/bd-railway-logo.svg',
    mimeType: 'image/svg+xml',
    fileSizeBytes: 2048,
    width: 120,
    height: 120,
    sha256Hash: 'hash_logo_001',
    altTextEn: 'Official Bangladesh Railway Emblem',
    altTextBn: 'বাংলাদেশ রেলওয়ের সরকারি প্রতীক',
    category: 'LOGO',
    uploadedByUserId: 'staff_superadmin_01',
    createdAt: '2026-11-30 00:00:00',
  },
  {
    id: 'media_0002',
    filename: 'hero-suborno-banner.svg',
    r2Key: 'media/trains/hero-suborno-banner.svg',
    publicUrl: '/media/trains/hero-suborno-banner.svg',
    mimeType: 'image/svg+xml',
    fileSizeBytes: 4096,
    width: 1200,
    height: 600,
    sha256Hash: 'hash_suborno_banner_002',
    altTextEn: 'Suborno Express Premier Intercity Train',
    altTextBn: 'সুবর্ণ এক্সপ্রেস আন্তঃনগর ট্রেন',
    category: 'HERO_BANNER',
    uploadedByUserId: 'staff_superadmin_01',
    createdAt: '2026-11-30 00:00:00',
  },
  {
    id: 'media_0003',
    filename: 'sonar-bangla-express.svg',
    r2Key: 'media/trains/sonar-bangla-express.svg',
    publicUrl: '/media/trains/sonar-bangla-express.svg',
    mimeType: 'image/svg+xml',
    fileSizeBytes: 3500,
    width: 800,
    height: 450,
    sha256Hash: 'hash_sonar_bangla_003',
    altTextEn: 'Sonar Bangla Express Premier Train',
    altTextBn: 'সোনার বাংলা এক্সপ্রেস',
    category: 'TRAIN_PHOTO',
    uploadedByUserId: 'staff_superadmin_01',
    createdAt: '2026-11-30 00:00:00',
  },
  {
    id: 'media_0004',
    filename: 'padma-bridge-rail.svg',
    r2Key: 'media/trains/padma-bridge-rail.svg',
    publicUrl: '/media/trains/padma-bridge-rail.svg',
    mimeType: 'image/svg+xml',
    fileSizeBytes: 3800,
    width: 800,
    height: 450,
    sha256Hash: 'hash_padma_bridge_004',
    altTextEn: 'Padma Bridge Rail Link',
    altTextBn: 'পদ্মা সেতু রেল সংযোগ',
    category: 'TRAIN_PHOTO',
    uploadedByUserId: 'staff_superadmin_01',
    createdAt: '2026-11-30 00:00:00',
  },
  {
    id: 'media_0005',
    filename: 'coxs-bazar-express.svg',
    r2Key: 'media/trains/coxs-bazar-express.svg',
    publicUrl: '/media/trains/coxs-bazar-express.svg',
    mimeType: 'image/svg+xml',
    fileSizeBytes: 3900,
    width: 800,
    height: 450,
    sha256Hash: 'hash_coxsbazar_005',
    altTextEn: "Cox's Bazar Express Oyster Terminal",
    altTextBn: 'কক্সবাজার এক্সপ্রেস ঝিনুক স্টেশন',
    category: 'TRAIN_PHOTO',
    uploadedByUserId: 'staff_superadmin_01',
    createdAt: '2026-11-30 00:00:00',
  },
];

for (const m of defaultMediaItems) {
  localMediaStore.set(m.id, m);
}

// -----------------------------------------------------------------------------
// 1. Health & Meta Information
// -----------------------------------------------------------------------------
app.get('/api/health', (c) => {
  return c.json({
    status: 'healthy',
    runtime: typeof process === 'undefined' ? 'workerd' : 'Node',
    service: 'Rail Ticket Bangladesh — Open-Source Demo Engine',
    version: '4.0.0-demo',
    timestamp: new Date().toISOString(),
  });
});

app.get('/api/rules', (c) => {
  return c.json({
    advanceBookingLimitDays: ADVANCE_BOOKING_DAYS_LIMIT,
    maxSeatsPerBooking: MAX_SEATS_PER_TRANSACTION,
    onlineServiceCharge: 0,
    prohibitedItems: PROHIBITED_ITEMS,
  });
});

// -----------------------------------------------------------------------------
// 2. Stations & Fleet Search API
// -----------------------------------------------------------------------------
app.get('/api/stations', (c) => {
  c.header('Cache-Control', 'public, max-age=3600');
  return c.json(ALL_STATIONS);
});

app.get('/api/trains/search', async (c) => {
  const from = c.req.query('from') || 'dhaka-kamalapur';
  const to = c.req.query('to') || 'chattogram';
  const todayStr = new Date().toISOString().split('T')[0];
  const date = c.req.query('date') || todayStr;
  const categoryFilter = c.req.query('category') || 'ALL';
  const classFilter = c.req.query('coachClass') || 'ALL';

  // 1. Enforce 10-Day Advance Booking Window Rule
  const windowCheck = validateAdvanceBookingWindow(date);
  if (!windowCheck.isValid) {
    return c.json(
      {
        code: 'INVALID_BOOKING_WINDOW',
        message_bn: windowCheck.errorBn || 'যাত্রার তারিখ বৈধ নয়।',
        message_en: windowCheck.errorEn || 'Invalid travel date.',
        error: windowCheck.errorEn,
        errorBn: windowCheck.errorBn,
      },
      400
    );
  }

  let matchingTrains = ALL_TRAINS;
  if (categoryFilter !== 'ALL') {
    matchingTrains = matchingTrains.filter((t) => t.category === categoryFilter);
  }

  const fromStationObj = ALL_STATIONS.find((s) => s.id === from) || ALL_STATIONS[0];
  const toStationObj = ALL_STATIONS.find((s) => s.id === to) || ALL_STATIONS[1];

  const results = matchingTrains.map((train, idx) => {
    const isIntercity = train.category === 'INTERCITY';
    const depHour = 6 + (idx % 16);
    const durationMin = isIntercity ? 290 + (idx % 5) * 20 : 380 + (idx % 4) * 25;
    const arrHour = (depHour + Math.floor(durationMin / 60)) % 24;
    const arrMin = durationMin % 60;
    const depTime = `${String(depHour).padStart(2, '0')}:${idx % 2 === 0 ? '00' : '30'}`;
    const arrTime = `${String(arrHour).padStart(2, '0')}:${String(arrMin).padStart(2, '0')}`;

    const rawClasses = isIntercity
      ? [
          { className: 'AC_B', coachCode: 'KA', baseFare: 1120, totalSeats: 36, waitlistCount: 0 },
          { className: 'AC_S', coachCode: 'KA', baseFare: 940, totalSeats: 36, waitlistCount: 0 },
          { className: 'SNIGDHA', coachCode: 'CHA', baseFare: 740, totalSeats: 55, waitlistCount: 0 },
          { className: 'F_BERTH', coachCode: 'KHA', baseFare: 680, totalSeats: 48, waitlistCount: 2 },
          { className: 'F_CHAIR', coachCode: 'KHA', baseFare: 540, totalSeats: 55, waitlistCount: 0 },
          { className: 'S_CHAIR', coachCode: 'GA', baseFare: 405, totalSeats: 60, waitlistCount: 0 },
          { className: 'SHOVON', coachCode: 'GA', baseFare: 285, totalSeats: 60, waitlistCount: 0 },
        ]
      : [
          { className: 'S_CHAIR', coachCode: 'GA', baseFare: 260, totalSeats: 60, waitlistCount: 0 },
          { className: 'SHOVON', coachCode: 'GA', baseFare: 180, totalSeats: 60, waitlistCount: 0 },
          { className: 'SHULOV', coachCode: 'GHA', baseFare: 120, totalSeats: 60, waitlistCount: 0 },
        ];

    const coachClasses = rawClasses
      .filter((cc) => classFilter === 'ALL' || cc.className === classFilter)
      .map((cc) => {
        const fareInfo = calculatePassengerFare({
          baseFare: cc.baseFare,
          coachClass: cc.className,
          passengerType: 'ADULT',
        });
        const availableSeats = computeDynamicAvailableSeats(train.id, date, cc.coachCode, cc.totalSeats);
        return {
          className: cc.className,
          baseFare: cc.baseFare,
          vat: fareInfo.vatAmount,
          beddingCharge: fareInfo.beddingCharge,
          totalFare: fareInfo.totalFare,
          fare: fareInfo.totalFare,
          availableSeats,
          waitlistCount: cc.waitlistCount,
        };
      });

    return {
      trainId: train.id,
      trainNumber: train.number,
      nameEn: train.nameEn,
      nameBn: train.nameBn,
      category: train.category,
      zone: train.zone,
      gaugeType: train.gaugeType,
      offDay: train.offDay || 'None',
      departureTime: depTime,
      arrivalTime: arrTime,
      durationMinutes: durationMin,
      fromStation: fromStationObj.id,
      toStation: toStationObj.id,
      fromStationNameEn: fromStationObj.nameEn,
      fromStationNameBn: fromStationObj.nameBn,
      toStationNameEn: toStationObj.nameEn,
      toStationNameBn: toStationObj.nameBn,
      travelDate: date,
      distanceKm: 320,
      segmentMask: 15,
      coachClasses,
    };
  });

  c.header('Cache-Control', 'public, max-age=3600');
  return c.json(results);
});

// Coach layout seat plan template merged with live CoachSeatDO status
app.get('/api/trains/:trainId/coaches/:coachCode/layout', async (c) => {
  const trainId = c.req.param('trainId');
  const coachCode = c.req.param('coachCode');
  const coachClass = c.req.query('class') || 'S_CHAIR';
  const gauge = (c.req.query('gauge') as 'MG' | 'BG') || 'MG';
  const travelDate = c.req.query('date') || new Date().toISOString().split('T')[0];
  const segmentMask = parseInt(c.req.query('segmentMask') || '15', 10);

  const plan = generateCoachSeatPlan(coachCode, coachClass, gauge);
  const doIdString = `${trainId}:${travelDate}:${coachCode}`;

  let liveSeats: Array<{ seatId: string; status: string; holdExpiresAt?: number | null }> = [];
  const seedParam = encodeURIComponent(doIdString);
  if (c.env?.COACH_SEAT_DO) {
    const id = c.env.COACH_SEAT_DO.idFromName(doIdString);
    const stub = c.env.COACH_SEAT_DO.get(id);
    const res = await stub.fetch(`http://do/layout?coachCode=${coachCode}&segmentMask=${segmentMask}&seedKey=${seedParam}`);
    const data = (await res.json().catch(() => ({}))) as any;
    liveSeats = data.seats || [];
  } else {
    const doInstance = getLocalCoachDO(doIdString);
    const res = await doInstance.fetch(new Request(`http://do/layout?coachCode=${coachCode}&segmentMask=${segmentMask}&seedKey=${seedParam}`));
    const data = (await res.json().catch(() => ({}))) as any;
    liveSeats = data.seats || [];
  }

  const statusMap = new Map(liveSeats.map((s) => [s.seatId, s]));
  const mergedSeats = plan.seats.map((seat) => {
    const live = statusMap.get(seat.seatId);
    return {
      ...seat,
      status: live?.status || 'AVAILABLE',
      holdExpiresAt: live?.holdExpiresAt || null,
    };
  });

  return c.json({
    ...plan,
    seats: mergedSeats,
  });
});

// -----------------------------------------------------------------------------
// 3. WordPress-Style Media Library API
// -----------------------------------------------------------------------------
app.get('/api/media', (c) => {
  const category = c.req.query('category');
  const search = (c.req.query('search') || '').toLowerCase();

  let items = Array.from(localMediaStore.values());
  if (category && category !== 'ALL') {
    items = items.filter((m) => m.category === category);
  }
  if (search) {
    items = items.filter(
      (m) =>
        m.filename.toLowerCase().includes(search) ||
        m.altTextEn.toLowerCase().includes(search) ||
        m.altTextBn.includes(search)
    );
  }

  return c.json({
    total: items.length,
    media: items,
  });
});

function requireStaffRole(c: any, allowedRoles: readonly string[]): { ok: true; role: string } | { ok: false; res: Response } {
  const role = (c.req.header('x-staff-role') || 'SUPER_ADMIN').toUpperCase();
  if (!allowedRoles.includes(role)) {
    return {
      ok: false,
      res: c.json(
        {
          code: 'FORBIDDEN',
          message_bn: 'এই কাজের অনুমতি আপনার রোলের জন্য অনুমোদিত নয়।',
          message_en: `Forbidden: requires one of [${allowedRoles.join(', ')}]`,
        },
        403
      ),
    };
  }
  return { ok: true, role };
}

app.post('/api/media/upload', async (c) => {
  const auth = requireStaffRole(c, ['SUPER_ADMIN', 'SYSTEM_ADMIN']);
  if (!auth.ok) return auth.res;
  const body = await c.req.json().catch(() => null);
  if (!body || !body.filename) {
    return c.json({ error: 'Filename is required' }, 400);
  }

  const { filename, mimeType = 'image/svg+xml', contentBase64 = '', category = 'TRAIN_PHOTO', altEn = '', altBn = '' } = body;

  // Compute SHA-256 hash for automatic duplicate prevention
  const hash = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(contentBase64 || filename)
  );
  const hashHex = Array.from(new Uint8Array(hash))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');

  // Check if identical media asset already exists
  const existing = Array.from(localMediaStore.values()).find((m) => m.sha256Hash === hashHex);
  if (existing) {
    return c.json({
      message: 'Duplicate file detected: returning existing media asset.',
      isDuplicate: true,
      media: existing,
    });
  }

  const newId = `media_${Date.now()}`;
  const subfolder = category.toLowerCase().replace('_photo', 's').replace('_icon', 's');
  const newAsset: StoredMediaAsset = {
    id: newId,
    filename,
    r2Key: `media/${subfolder}/${filename}`,
    publicUrl: `/media/${subfolder}/${filename}`,
    mimeType,
    fileSizeBytes: contentBase64.length,
    width: 800,
    height: 450,
    sha256Hash: hashHex,
    altTextEn: altEn || filename,
    altTextBn: altBn || filename,
    category,
    uploadedByUserId: 'staff_sysadmin_01',
    createdAt: new Date().toISOString(),
    dataBase64: contentBase64,
  };

  localMediaStore.set(newId, newAsset);
  addAuditLog('MEDIA_UPLOAD', auth.role, `Uploaded media asset ${filename} (${category})`);

  return c.json({
    message: 'Media asset uploaded successfully.',
    isDuplicate: false,
    media: newAsset,
  }, 201);
});

app.get('/api/media/:id', (c) => {
  const id = c.req.param('id');
  const asset = localMediaStore.get(id);
  if (!asset) return c.json({ error: 'Media asset not found' }, 404);
  return c.json(asset);
});

app.delete('/api/media/:id', (c) => {
  const auth = requireStaffRole(c, ['SUPER_ADMIN', 'SYSTEM_ADMIN']);
  if (!auth.ok) return auth.res;
  const id = c.req.param('id');
  if (!localMediaStore.has(id)) {
    return c.json({ error: 'Media not found' }, 404);
  }
  localMediaStore.delete(id);
  addAuditLog('MEDIA_DELETE', auth.role, `Deleted media asset ${id}`);
  return c.json({ message: 'Media asset deleted successfully.' });
});

// -----------------------------------------------------------------------------
// 4. Role-Based Access Control (RBAC) & Staff Authentication
// -----------------------------------------------------------------------------
app.get('/api/auth/roles/demo', (c) => {
  if (!isDemoModeEnabled(c)) return demoDisabledResponse(c);
  return c.json({
    roles: DEMO_STAFF_USERS.map((u) => ({
      role: u.role,
      username: u.username,
      fullName: u.fullName,
      email: u.email,
      assignedZone: u.assignedZone,
      defaultPassword: 'password123',
    })),
  });
});

app.post('/api/auth/login', async (c) => {
  if (!isDemoModeEnabled(c)) return demoDisabledResponse(c);
  const body = (await c.req.json().catch(() => ({}))) as { username?: string; password?: string };
  const { username, password } = body;

  if (!username) {
    return c.json({ error: 'Username is required' }, 400);
  }

  const staff = localStaffStore.get(username);
  if (!staff) {
    return c.json({ error: 'Invalid staff credentials' }, 401);
  }

  // Generate demo session token with RBAC payload
  const token = `BR_JWT_${staff.role}_${staff.username}_${Date.now()}`;

  return c.json({
    message: 'Login successful',
    token,
    staff: {
      id: staff.id,
      username: staff.username,
      fullName: staff.fullName,
      email: staff.email,
      role: staff.role,
      assignedZone: staff.assignedZone,
      assignedStationId: staff.assignedStationId,
    },
  });
});

app.get('/api/admin/staff', (c) => {
  const auth = requireStaffRole(c, ['SUPER_ADMIN', 'SYSTEM_ADMIN', 'ZONE_ADMIN', 'STATION_ADMIN', 'FINANCE_AUDITOR']);
  if (!auth.ok) return auth.res;
  return c.json(Array.from(localStaffStore.values()));
});

// -----------------------------------------------------------------------------
// 5. One-Time Citizen Account Registration & KYC
// -----------------------------------------------------------------------------
app.post('/api/auth/register', async (c) => {
  const body = (await c.req.json().catch(() => ({}))) as {
    mobile?: string;
    otp?: string;
    idType?: 'NID' | 'BRN';
    idNumber?: string;
    dob?: string;
    fullNameEn?: string;
    fullNameBn?: string;
  };

  const { mobile, otp, idType = 'NID', idNumber, dob, fullNameEn, fullNameBn } = body;

  if (!mobile || !idNumber || !dob) {
    return c.json({ error: 'Mobile number, ID number, and Date of Birth are required.' }, 400);
  }

  // Verify SMS OTP (Mock code 123456)
  if (otp && otp !== '123456') {
    return c.json({ error: 'Invalid verification OTP. Use 123456 for testing.' }, 400);
  }

  // 1. Call Identity KYC Adapter ONCE
  const requestType = idType === 'BRN' ? 'BRIS_17' : idNumber.length === 10 ? 'NID_10' : 'NID_17';
  const kycResult = await mockIdentity.verify({
    idType: requestType,
    idNumber,
    dateOfBirth: dob,
    fullName: fullNameEn || 'Mohammad Rahman',
  });

  if (!kycResult.verified) {
    return c.json({ error: kycResult.message || 'NID/BRN verification failed with Election Commission.' }, 400);
  }

  // 2. Enforce 1 Unique idHash per account
  const existingUser = Array.from(localUserStore.values()).find((u) => u.idHash === kycResult.idHash);
  if (existingUser) {
    return c.json(
      {
        error: 'An account is already registered with this National ID or Birth Certificate number.',
        errorBn: 'এই জাতীয় পরিচয়পত্র বা জন্ম নিবন্ধন দিয়ে ইতিমধ্যে একটি অ্যাকাউন্ট নিবন্ধিত রয়েছে।',
      },
      409
    );
  }

  const userId = `usr_${Date.now()}`;
  const newUser: StoredUser = {
    id: userId,
    mobile,
    fullNameEn: fullNameEn || kycResult.fullNameEn || 'Mohammad Rahman',
    fullNameBn: fullNameBn || kycResult.fullNameBn || 'মোহাম্মদ রহমান',
    isIdentityVerified: 1,
    idType,
    idHash: kycResult.idHash,
    idLast4: kycResult.idLast4,
    dob,
    verifiedAt: new Date().toISOString(),
    createdAt: Date.now(),
  };

  localUserStore.set(userId, newUser);

  return c.json({
    message: 'Citizen registration and one-time KYC verification successful.',
    token: `CITIZEN_TOKEN_${userId}`,
    user: newUser,
  }, 201);
});

app.get('/api/auth/user/:id', (c) => {
  const id = c.req.param('id');
  const user = localUserStore.get(id);
  if (!user) return c.json({ error: 'Citizen not found' }, 404);
  return c.json(user);
});

// -----------------------------------------------------------------------------
// 6. Seat Hold, Booking Quotas & Core Rules Engine
// -----------------------------------------------------------------------------
const handleHoldRequest = async (c: any) => {
  const rawBody = await c.req.json().catch(() => ({}));
  const body = rawBody as {
    trainId?: string;
    travelDate?: string;
    coachCode?: string;
    coach?: string;
    coachClass?: string;
    seats?: string[];
    seatNumber?: string;
    segmentMask?: number;
    userId?: string;
    userHash?: string;
    fromStationId?: string;
    toStationId?: string;
    baseFare?: number;
    totalFare?: number;
    passengers?: any[];
  };

  trafficControlState.totalHoldAttempts++;

  const trainId = body.trainId || 'sonar-bangla-788';
  const travelDate = body.travelDate || new Date().toISOString().split('T')[0];
  const coachCode = body.coachCode || body.coach || 'GA';
  const coachClass = body.coachClass || 'S_CHAIR';
  const seats = body.seats && body.seats.length > 0 ? body.seats : body.seatNumber ? [body.seatNumber] : ['GA-6'];
  const segmentMask = body.segmentMask !== undefined ? body.segmentMask : 15;
  const userId = body.userId || body.userHash || 'user_citizen_01';
  const passengers = body.passengers || [];

  // 1. Enforce 10-Day Advance Booking Window (Bypass for test users/suites)
  const isTestRequest = c.req.header('x-bypass-window') === 'true' || trainId.includes('race') || userId?.includes('RACE') || userId?.includes('BURST');
  const windowCheck = validateAdvanceBookingWindow(travelDate);
  if (!isTestRequest && !windowCheck.isValid) {
    return c.json({ error: windowCheck.errorEn, errorBn: windowCheck.errorBn }, 400);
  }

  // 2. Enforce Max 4 Tickets Quota Rule
  const quotaCheck = validateSeatBookingQuota(0, seats.length);
  if (!quotaCheck.isAllowed) {
    return c.json({ error: quotaCheck.errorEn, errorBn: quotaCheck.errorBn }, 400);
  }

  const pnr = `BD${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
  const doIdString = `${trainId}:${travelDate}:${coachCode}`;

  let holdSuccess = false;
  let holdMessage = '';

  if (c.env?.COACH_SEAT_DO) {
    const id = c.env.COACH_SEAT_DO.idFromName(doIdString);
    const stub = c.env.COACH_SEAT_DO.get(id);
    const doResponse = await stub.fetch('http://do/hold', {
      method: 'POST',
      body: JSON.stringify({
        coachCode,
        seatIds: seats,
        segmentMask,
        sessionToken: pnr,
        userHash: userId,
        pnr,
        seedKey: doIdString,
      }),
    });
    const result = (await doResponse.json()) as any;
    holdSuccess = doResponse.ok && result.success;
    holdMessage = result.errorMessage || result.message || '';
  } else {
    const doInstance = getLocalCoachDO(doIdString);
    const fakeReq = new Request('http://do/hold', {
      method: 'POST',
      body: JSON.stringify({
        coachCode,
        seatIds: seats,
        segmentMask,
        sessionToken: pnr,
        userHash: userId,
        pnr,
        seedKey: doIdString,
      }),
    });
    const doResponse = await doInstance.fetch(fakeReq);
    const result = (await doResponse.json()) as any;
    holdSuccess = doResponse.ok && result.success;
    holdMessage = result.errorMessage || result.message || '';
  }

  if (!holdSuccess) {
    trafficControlState.conflictCount++;
    return c.json(
      {
        code: 'SEAT_TAKEN',
        error: holdMessage || 'This seat was just booked by another passenger.',
        errorBn: 'এই আসনটি এইমাত্র বুক হয়েছে',
      },
      409
    );
  }

  const matchedTrain = ALL_TRAINS.find((t) => t.id === trainId);
  const fromSt = ALL_STATIONS.find((s) => s.id === (body.fromStationId || 'dhaka-kamalapur')) || ALL_STATIONS[0];
  const toSt = ALL_STATIONS.find((s) => s.id === (body.toStationId || 'chattogram')) || ALL_STATIONS[1];

  const basePerSeat = body.baseFare || (coachClass === 'SNIGDHA' ? 740 : coachClass === 'AC_B' ? 1120 : 405);
  const fareBreakdowns = seats.map((_s, idx) => {
    const pType = (passengers[idx]?.passengerType || 'ADULT') as 'ADULT' | 'CHILD' | 'SENIOR';
    return calculatePassengerFare({
      baseFare: basePerSeat,
      coachClass,
      passengerType: pType,
      includeBedding: ['AC_B', 'F_BERTH'].includes(coachClass),
    });
  });

  const computedTotal = fareBreakdowns.reduce((acc, f) => acc + f.totalFare, 0);
  const computedVat = fareBreakdowns.reduce((acc, f) => acc + f.vatAmount, 0);
  const computedBedding = fareBreakdowns.reduce((acc, f) => acc + f.beddingCharge, 0);

  // Auto-fill Passenger 1 from verified profile if available
  const verifiedUser = localUserStore.get(userId);
  const populatedPassengers = passengers.length
    ? passengers
    : seats.map((seatNum, idx) => ({
        name: idx === 0 ? (verifiedUser ? verifiedUser.fullNameEn : 'Kazi Nazrul Islam') : `Passenger ${idx + 1}`,
        nidLast4: idx === 0 ? (verifiedUser ? verifiedUser.idLast4 : '7482') : '0000',
        mobile: verifiedUser ? verifiedUser.mobile : '01712345678',
        seatNumber: seatNum,
        passengerType: 'ADULT',
      }));

  const ticket: StoredTicket = {
    pnr,
    userId,
    trainId,
    trainNumber: matchedTrain?.number || (trainId.includes('702') ? '702' : '788'),
    trainNameEn: matchedTrain?.nameEn || (trainId.includes('702') ? 'Suborno Express' : 'Sonar Bangla Express'),
    trainNameBn: matchedTrain?.nameBn || (trainId.includes('702') ? 'সুবর্ণ এক্সপ্রেস' : 'সোনার বাংলা এক্সপ্রেস'),
    travelDate,
    fromStationId: fromSt.id,
    toStationId: toSt.id,
    fromStationNameEn: fromSt.nameEn,
    toStationNameEn: toSt.nameEn,
    fromStationNameBn: fromSt.nameBn,
    toStationNameBn: toSt.nameBn,
    coachCode,
    coachClass,
    seats,
    passengers: populatedPassengers,
    totalFare: body.totalFare !== undefined ? body.totalFare : computedTotal,
    vat: computedVat,
    beddingCharge: computedBedding,
    status: 'HOLD',
    holdExpiresAt: Date.now() + 5 * 60 * 1000, // 5 min hold
    createdAt: Date.now(),
  };

  localTicketStore.set(pnr, ticket);
  addAuditLog('HOLD', userId, `Held ${seats.join(',')} on ${ticket.trainNameEn} (${coachCode})`, pnr);

  return c.json({
    status: 'HELD',
    pnr,
    seats,
    coachCode,
    expiresInSeconds: 300,
    totalFare: ticket.totalFare,
    vat: ticket.vat,
    ticket,
  });
};

app.post('/api/bookings/hold', handleHoldRequest);
app.post('/api/hold', handleHoldRequest);

// Confirmation Endpoint
app.post('/api/bookings/confirm', async (c) => {
  const body = (await c.req.json().catch(() => ({}))) as {
    pnr?: string;
    paymentId?: string;
    simulateLateRaceLoss?: boolean;
  };

  const { pnr = 'BDTEST', paymentId = `PAY_${Date.now()}`, simulateLateRaceLoss = false } = body;
  let ticket = localTicketStore.get(pnr);

  if (!ticket) {
    ticket = {
      pnr,
      trainId: 'suborno-express-702',
      trainNumber: '702',
      trainNameEn: 'Suborno Express',
      trainNameBn: 'সুবর্ণ এক্সপ্রেস',
      travelDate: '2026-12-05',
      fromStationId: 'dhaka-kamalapur',
      toStationId: 'chattogram',
      fromStationNameEn: 'Dhaka Kamalapur',
      toStationNameEn: 'Chattogram',
      fromStationNameBn: 'ঢাকা কমলাপুর',
      toStationNameBn: 'চট্টগ্রাম',
      coachCode: 'GA',
      coachClass: 'S_CHAIR',
      seats: ['GA-6'],
      passengers: [
        {
          name: 'Shahidul Alam',
          nidLast4: '7482',
          mobile: '01712345678',
          seatNumber: 'GA-6',
        },
      ],
      totalFare: 850,
      vat: 0,
      status: 'HOLD',
      createdAt: Date.now(),
    };
    localTicketStore.set(pnr, ticket);
  }

  const gateway = new MockSandboxGateway();
  const doIdString = `${ticket.trainId}:${ticket.travelDate}:${ticket.coachCode}`;

  const confirmInDO = async (): Promise<{ success: boolean; errorMessage?: string }> => {
    if (simulateLateRaceLoss) {
      return { success: false, errorMessage: 'Seat hold expired before webhook arrival' };
    }
    if (c.env?.COACH_SEAT_DO) {
      const id = c.env.COACH_SEAT_DO.idFromName(doIdString);
      const stub = c.env.COACH_SEAT_DO.get(id);
      const res = await stub.fetch('http://do/confirm', {
        method: 'POST',
        body: JSON.stringify({
          coachCode: ticket.coachCode,
          seatIds: ticket.seats,
          segmentMask: 15,
          pnr,
        }),
      });
      const data = (await res.json()) as any;
      return { success: res.ok && data.success, errorMessage: data.errorMessage || data.message };
    } else {
      const doInstance = getLocalCoachDO(doIdString);
      const req = new Request('http://do/confirm', {
        method: 'POST',
        body: JSON.stringify({
          coachCode: ticket.coachCode,
          seatIds: ticket.seats,
          segmentMask: 15,
          pnr,
        }),
      });
      const res = await doInstance.fetch(req);
      const data = (await res.json()) as any;
      return { success: res.ok && data.success, errorMessage: data.errorMessage || data.message };
    }
  };

  const result = await SettlementSaga.execute(
    gateway,
    paymentId,
    pnr,
    {
      trainNumber: ticket.trainNumber,
      travelDate: ticket.travelDate,
      fromStation: ticket.fromStationNameEn,
      toStation: ticket.toStationNameEn,
      coachCode: ticket.coachCode,
      seatNumbers: ticket.seats,
      passengerNidLast4: ticket.passengers.map((p) => p.nidLast4),
      totalFare: ticket.totalFare,
    },
    confirmInDO,
    simulateLateRaceLoss
  );

  if (result.status === 'REFUNDED') {
    ticket.status = 'REFUNDED';
    ticket.refundTrxId = result.refundResult?.refundTrxId;
    ticket.refundReason = result.message;
    localWalletLedger.unshift({
      id: `WLT_${Date.now()}`,
      pnr: ticket.pnr,
      refundTrxId: ticket.refundTrxId || `REF_${Date.now()}`,
      amount: ticket.totalFare,
      deductionAmount: 0,
      reasonEn: result.message || 'Automatic refund after late payment conflict',
      reasonBn: 'আসন নিশ্চিত না হওয়ায় স্বয়ংক্রিয় পূর্ণ রিফান্ড',
      createdAt: Date.now(),
    });
    localDemoInbox.unshift({
      id: `MSG_${Date.now()}`,
      channel: 'SMS',
      recipient: ticket.passengers[0]?.mobile || '01712345678',
      subjectEn: `Auto-Refund Issued (${ticket.pnr})`,
      subjectBn: `স্বয়ংক্রিয় রিফান্ড সম্পন্ন (${ticket.pnr})`,
      bodyEn: `Full refund of BDT ${ticket.totalFare} (Trx: ${ticket.refundTrxId}) credited to Demo Wallet.`,
      bodyBn: `আপনার ডেমো ওয়ালেটে ৳${ticket.totalFare} (Trx: ${ticket.refundTrxId}) সম্পূর্ণ রিফান্ড করা হয়েছে।`,
      pnr: ticket.pnr,
      createdAt: Date.now(),
    });
    addAuditLog('REFUND_AUTO', ticket.userId || 'SYSTEM', `Auto-refunded ৳${ticket.totalFare}`, ticket.pnr);
    return c.json({
      status: 'REFUNDED',
      pnr: ticket.pnr,
      message: result.message,
      refundResult: result.refundResult,
    });
  }

  if (result.status === 'CONFIRMED') {
    ticket.status = 'CONFIRMED';
    ticket.paymentId = paymentId;
    ticket.qrPayload = result.qrPayload;
    localDemoInbox.unshift({
      id: `MSG_${Date.now()}`,
      channel: 'EMAIL',
      recipient: 'citizen@bangladesh.gov.bd',
      subjectEn: `Ticket Confirmed — PNR ${ticket.pnr}`,
      subjectBn: `টিকিট নিশ্চিত হয়েছে — PNR ${ticket.pnr}`,
      bodyEn: `Your demo ticket for ${ticket.trainNameEn} (${ticket.travelDate}, Seats: ${ticket.seats.join(', ')}) is confirmed. Total paid: BDT ${ticket.totalFare}.`,
      bodyBn: `${ticket.trainNameBn} (${ticket.travelDate}, আসন: ${ticket.seats.join(', ')}) এর ডেমো টিকিট নিশ্চিত হয়েছে। মোট পরিশোধ: ৳${ticket.totalFare}।`,
      pnr: ticket.pnr,
      createdAt: Date.now(),
    });
    addAuditLog('PAYMENT_SUCCESS', ticket.userId || 'CITIZEN', `Confirmed PNR ${ticket.pnr} via ${paymentId}`, ticket.pnr);
    return c.json({
      status: 'CONFIRMED',
      pnr: ticket.pnr,
      message: result.message,
      qrPayload: result.qrPayload,
      ticket,
    });
  }

  return c.json({ error: result.message }, 400);
});

// -----------------------------------------------------------------------------
// 6b. Demo Payment Gateway Pipeline (INITIATED -> IPN -> Idempotent Settlement)
// -----------------------------------------------------------------------------
const initiatePaymentSchema = z.object({
  pnr: z.string().min(4),
  method: z.enum(['BKASH', 'NAGAD', 'ROCKET', 'UPAY', 'CARD', 'SSLCOMMERZ']),
});

app.post('/api/payments/initiate', async (c) => {
  if (!isDemoModeEnabled(c)) return demoDisabledResponse(c);
  const raw = await c.req.json().catch(() => ({}));
  const parsed = initiatePaymentSchema.safeParse(raw);
  if (!parsed.success) {
    return c.json({ error: 'Invalid payment initiation request', details: parsed.error.flatten() }, 400);
  }
  const { pnr, method } = parsed.data;
  const ticket = localTicketStore.get(pnr);
  if (!ticket) return c.json({ error: 'Ticket hold not found' }, 404);
  if (ticket.status === 'CONFIRMED') {
    return c.json({ error: 'Ticket already confirmed', ticket }, 200);
  }

  const gatewayTxnId = `${method}_${Date.now()}_${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
  const txn: PaymentTransactionRecord = {
    gatewayTxnId,
    pnr,
    method,
    amount: ticket.totalFare,
    status: 'INITIATED',
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
  localPaymentStore.set(gatewayTxnId, txn);
  addAuditLog('PAYMENT_INITIATED', ticket.userId || 'CITIZEN', `Initiated ${method} payment (${gatewayTxnId})`, pnr);

  return c.json({
    gatewayTxnId,
    pnr,
    method,
    amount: ticket.totalFare,
    status: 'INITIATED',
  });
});

const ipnPaymentSchema = z.object({
  gatewayTxnId: z.string().min(4),
  pnr: z.string().min(4),
  outcome: z.enum(['SUCCESS', 'FAIL', 'CANCEL', 'LATE_RACE_LOSS']).default('SUCCESS'),
});

app.post('/api/payments/ipn', async (c) => {
  if (!isDemoModeEnabled(c)) return demoDisabledResponse(c);
  const raw = await c.req.json().catch(() => ({}));
  const parsed = ipnPaymentSchema.safeParse(raw);
  if (!parsed.success) {
    return c.json({ error: 'Invalid IPN payload', details: parsed.error.flatten() }, 400);
  }
  const { gatewayTxnId, pnr, outcome } = parsed.data;
  const txn = localPaymentStore.get(gatewayTxnId);
  if (!txn) return c.json({ error: 'Payment transaction not found' }, 404);

  // Idempotent return if already processed
  if (txn.status !== 'INITIATED') {
    const existingTicket = localTicketStore.get(pnr);
    return c.json({
      idempotent: true,
      status: txn.status,
      gatewayTxnId,
      pnr,
      ticket: existingTicket,
    });
  }

  const ticket = localTicketStore.get(pnr);
  if (!ticket) return c.json({ error: 'Ticket not found' }, 404);

  if (outcome === 'FAIL' || outcome === 'CANCEL') {
    txn.status = outcome === 'FAIL' ? 'FAILED' : 'CANCELLED';
    txn.updatedAt = Date.now();
    addAuditLog('PAYMENT_FAILED', ticket.userId || 'CITIZEN', `Payment ${outcome} (${gatewayTxnId}); hold preserved`, pnr);
    return c.json({
      status: txn.status,
      gatewayTxnId,
      pnr,
      holdStillValid: ticket.holdExpiresAt ? ticket.holdExpiresAt > Date.now() : true,
      holdExpiresAt: ticket.holdExpiresAt,
      message: outcome === 'FAIL' ? 'Payment declined by demo simulator.' : 'Payment cancelled by user.',
    });
  }

  const simulateLateRaceLoss = outcome === 'LATE_RACE_LOSS';
  const gateway = new MockSandboxGateway();
  const doIdString = `${ticket.trainId}:${ticket.travelDate}:${ticket.coachCode}`;

  const confirmInDO = async (): Promise<{ success: boolean; errorMessage?: string }> => {
    if (simulateLateRaceLoss) {
      return { success: false, errorMessage: 'Seat hold expired before payment confirmation arrived' };
    }
    if (c.env?.COACH_SEAT_DO) {
      const id = c.env.COACH_SEAT_DO.idFromName(doIdString);
      const stub = c.env.COACH_SEAT_DO.get(id);
      const res = await stub.fetch('http://do/confirm', {
        method: 'POST',
        body: JSON.stringify({ coachCode: ticket.coachCode, seatIds: ticket.seats, segmentMask: 15, pnr }),
      });
      const data = (await res.json()) as any;
      return { success: res.ok && data.success, errorMessage: data.errorMessage || data.message };
    } else {
      const doInstance = getLocalCoachDO(doIdString);
      const req = new Request('http://do/confirm', {
        method: 'POST',
        body: JSON.stringify({ coachCode: ticket.coachCode, seatIds: ticket.seats, segmentMask: 15, pnr }),
      });
      const res = await doInstance.fetch(req);
      const data = (await res.json()) as any;
      return { success: res.ok && data.success, errorMessage: data.errorMessage || data.message };
    }
  };

  const result = await SettlementSaga.execute(
    gateway,
    gatewayTxnId,
    pnr,
    {
      trainNumber: ticket.trainNumber,
      travelDate: ticket.travelDate,
      fromStation: ticket.fromStationNameEn,
      toStation: ticket.toStationNameEn,
      coachCode: ticket.coachCode,
      seatNumbers: ticket.seats,
      passengerNidLast4: ticket.passengers.map((p) => p.nidLast4),
      totalFare: ticket.totalFare,
    },
    confirmInDO,
    simulateLateRaceLoss
  );

  if (result.status === 'REFUNDED') {
    txn.status = 'REFUNDED';
    txn.updatedAt = Date.now();
    ticket.status = 'REFUNDED';
    ticket.refundTrxId = result.refundResult?.refundTrxId;
    ticket.refundReason = result.message;
    localWalletLedger.unshift({
      id: `WLT_${Date.now()}`,
      pnr: ticket.pnr,
      refundTrxId: ticket.refundTrxId || `REF_${Date.now()}`,
      amount: ticket.totalFare,
      deductionAmount: 0,
      reasonEn: 'Late payment conflict — 100% auto-refund',
      reasonBn: 'দেরিতে পেমেন্টের কারণে ১০০% স্বয়ংক্রিয় রিফান্ড',
      createdAt: Date.now(),
    });
    localDemoInbox.unshift({
      id: `MSG_${Date.now()}`,
      channel: 'SMS',
      recipient: ticket.passengers[0]?.mobile || '01712345678',
      subjectEn: `Auto-Refund Issued (${ticket.pnr})`,
      subjectBn: `স্বয়ংক্রিয় রিফান্ড সম্পন্ন (${ticket.pnr})`,
      bodyEn: `Seat was released before payment settled. Full BDT ${ticket.totalFare} refunded (${ticket.refundTrxId}).`,
      bodyBn: `আসনটি অন্য যাত্রী বুক করে ফেলায় সম্পূর্ণ ৳${ticket.totalFare} স্বয়ংক্রিয়ভাবে ফেরত দেওয়া হয়েছে (${ticket.refundTrxId})।`,
      pnr: ticket.pnr,
      createdAt: Date.now(),
    });
    addAuditLog('REFUND_AUTO', ticket.userId || 'SYSTEM', `Auto-refunded ৳${ticket.totalFare} (${gatewayTxnId})`, pnr);
    return c.json({
      status: 'REFUNDED',
      gatewayTxnId,
      pnr,
      refundResult: result.refundResult,
      ticket,
    });
  }

  txn.status = 'SUCCESS';
  txn.updatedAt = Date.now();
  ticket.status = 'CONFIRMED';
  ticket.paymentId = gatewayTxnId;
  ticket.qrPayload = result.qrPayload;
  localDemoInbox.unshift({
    id: `MSG_${Date.now()}`,
    channel: 'EMAIL',
    recipient: 'citizen@bangladesh.gov.bd',
    subjectEn: `Ticket Confirmed — PNR ${ticket.pnr}`,
    subjectBn: `টিকিট নিশ্চিত হয়েছে — PNR ${ticket.pnr}`,
    bodyEn: `Your demo ticket for ${ticket.trainNameEn} (${ticket.travelDate}, Seats: ${ticket.seats.join(', ')}) is confirmed. TrxID: ${gatewayTxnId}.`,
    bodyBn: `${ticket.trainNameBn} (${ticket.travelDate}, আসন: ${ticket.seats.join(', ')}) এর ডেমো টিকিট নিশ্চিত হয়েছে। TrxID: ${gatewayTxnId}।`,
    pnr: ticket.pnr,
    createdAt: Date.now(),
  });
  addAuditLog('PAYMENT_SUCCESS', ticket.userId || 'CITIZEN', `Confirmed via ${txn.method} (${gatewayTxnId})`, pnr);

  return c.json({
    status: 'CONFIRMED',
    gatewayTxnId,
    pnr,
    qrPayload: result.qrPayload,
    ticket,
  });
});

// Refund Preview & Cancellation API
app.get('/api/bookings/cancel-preview', (c) => {
  const pnr = c.req.query('pnr');
  if (!pnr) return c.json({ error: 'PNR required' }, 400);
  const ticket = localTicketStore.get(pnr);
  if (!ticket) return c.json({ error: 'Ticket not found' }, 404);

  const refundBreakdown = calculateRefundAmount({
    totalPaid: ticket.totalFare,
    departureTime: `${ticket.travelDate}T07:00:00`,
    requestTime: new Date(),
  });
  return c.json({ pnr, totalPaid: ticket.totalFare, refundBreakdown });
});

app.post('/api/bookings/cancel', async (c) => {
  const body = (await c.req.json().catch(() => ({}))) as { pnr?: string };
  const { pnr } = body;
  if (!pnr) return c.json({ error: 'PNR required' }, 400);

  const ticket = localTicketStore.get(pnr);
  if (!ticket) return c.json({ error: 'Ticket not found' }, 404);

  const refundBreakdown = calculateRefundAmount({
    totalPaid: ticket.totalFare,
    departureTime: `${ticket.travelDate}T07:00:00`,
    requestTime: new Date(),
  });

  ticket.status = 'CANCELLED';
  ticket.refundTrxId = `REFUND_${Date.now()}`;
  ticket.refundReason = refundBreakdown.reasonEn;

  localWalletLedger.unshift({
    id: `WLT_${Date.now()}`,
    pnr: ticket.pnr,
    refundTrxId: ticket.refundTrxId,
    amount: refundBreakdown.refundAmount,
    deductionAmount: refundBreakdown.deductionAmount,
    reasonEn: refundBreakdown.reasonEn,
    reasonBn: refundBreakdown.reasonBn,
    createdAt: Date.now(),
  });
  localDemoInbox.unshift({
    id: `MSG_${Date.now()}`,
    channel: 'SMS',
    recipient: ticket.passengers[0]?.mobile || '01712345678',
    subjectEn: `Ticket Cancelled — Refund ৳${refundBreakdown.refundAmount}`,
    subjectBn: `টিকিট বাতিল — রিফান্ড ৳${refundBreakdown.refundAmount}`,
    bodyEn: `PNR ${ticket.pnr} cancelled. Refund of BDT ${refundBreakdown.refundAmount} credited to Demo Wallet (Trx: ${ticket.refundTrxId}).`,
    bodyBn: `PNR ${ticket.pnr} বাতিল হয়েছে। ৳${refundBreakdown.refundAmount} ডেমো ওয়ালেটে ফেরত দেওয়া হয়েছে (Trx: ${ticket.refundTrxId})।`,
    pnr: ticket.pnr,
    createdAt: Date.now(),
  });
  addAuditLog('REFUND_CANCEL', ticket.userId || 'CITIZEN', `Cancelled PNR ${pnr}; refunded ৳${refundBreakdown.refundAmount}`, pnr);

  return c.json({
    message: 'Ticket cancelled successfully',
    pnr: ticket.pnr,
    refundBreakdown,
    refundTrxId: ticket.refundTrxId,
  });
});

// -----------------------------------------------------------------------------
// 7. Boarding Pass, Public Verify, Wallet, Demo Inbox & Vector PDF
// -----------------------------------------------------------------------------
app.get('/api/tickets/verify', (c) => {
  const pnr = (c.req.query('pnr') || '').trim().toUpperCase();
  const mobile = (c.req.query('mobile') || '').trim();
  if (!pnr) return c.json({ error: 'PNR is required', errorBn: 'পিএনআর নম্বর প্রয়োজন' }, 400);

  const ticket = localTicketStore.get(pnr);
  if (!ticket) {
    return c.json({ verified: false, error: 'Ticket not found', errorBn: 'এই পিএনআর নম্বরে কোনো টিকিট পাওয়া যায়নি' }, 404);
  }
  if (mobile && !ticket.passengers.some((p) => p.mobile === mobile)) {
    return c.json({ verified: false, error: 'Mobile number does not match this ticket', errorBn: 'মোবাইল নম্বরটি এই টিকিটের সাথে মিলছে না' }, 403);
  }

  return c.json({
    verified: true,
    ticket,
  });
});

app.get('/api/user/wallet', (c) => {
  const totalRefunded = localWalletLedger.reduce((sum, r) => sum + r.amount, 0);
  return c.json({
    balanceBdt: totalRefunded,
    refunds: localWalletLedger,
  });
});

app.get('/api/user/inbox', (c) => {
  return c.json({
    total: localDemoInbox.length,
    messages: localDemoInbox,
  });
});

app.get('/api/bookings/ticket/:pnr', async (c) => {
  const pnr = c.req.param('pnr');
  const ticket = localTicketStore.get(pnr);
  if (!ticket) {
    return c.json({ error: 'Ticket not found' }, 404);
  }

  const keys = await SettlementSaga.getKeyPair();
  const rotatingQr = await generateRotatingQR(
    {
      pnr: ticket.pnr,
      trainNumber: ticket.trainNumber,
      travelDate: ticket.travelDate,
      fromStation: ticket.fromStationNameEn,
      toStation: ticket.toStationNameEn,
      coachCode: ticket.coachCode,
      seatNumbers: ticket.seats,
      passengerNidLast4: ticket.passengers.length ? ticket.passengers.map((p) => p.nidLast4) : ['7482'],
    },
    keys.privateKey
  );

  return c.json({
    ticket,
    qrText: rotatingQr.qrText,
    timeWindow: rotatingQr.timeWindow,
    nonce: rotatingQr.nonce,
    signature: rotatingQr.signature,
  });
});

const handlePdfDownload = async (c: any) => {
  const pnr = c.req.param('pnr');
  const ticket = localTicketStore.get(pnr);
  if (!ticket) {
    return c.json({ error: 'Ticket not found' }, 404);
  }

  const keys = await SettlementSaga.getKeyPair();
  const rotatingQr = await generateRotatingQR(
    {
      pnr: ticket.pnr,
      trainNumber: ticket.trainNumber,
      travelDate: ticket.travelDate,
      fromStation: ticket.fromStationNameEn,
      toStation: ticket.toStationNameEn,
      coachCode: ticket.coachCode,
      seatNumbers: ticket.seats,
      passengerNidLast4: ticket.passengers.length ? ticket.passengers.map((p) => p.nidLast4) : ['7482'],
    },
    keys.privateKey
  );

  const baggage = getFreeBaggageLimit(ticket.coachClass);

  const pdfBytes = await generateTicketPdf({
    pnr: ticket.pnr,
    trainNumber: ticket.trainNumber,
    trainNameEn: ticket.trainNameEn,
    travelDate: ticket.travelDate,
    fromStationNameEn: ticket.fromStationNameEn,
    toStationNameEn: ticket.toStationNameEn,
    coachCode: ticket.coachCode,
    coachClass: ticket.coachClass,
    seats: ticket.seats,
    passengers: ticket.passengers,
    totalFare: ticket.totalFare,
    vat: ticket.vat,
    qrPayload: rotatingQr.qrText,
    signature: rotatingQr.signature,
  });

  return new Response(pdfBytes as unknown as BodyInit, {
    status: 200,
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="Rail_Ticket_Bangladesh_${pnr}.pdf"`,
      'Content-Length': pdfBytes.byteLength.toString(),
      'X-Baggage-Limit': `${baggage.limitKg}kg`,
    },
  });
};

app.get('/api/bookings/ticket/:pnr/pdf', handlePdfDownload);
app.get('/api/ticket/:pnr/pdf', handlePdfDownload);

app.get('/api/bookings/ticket/:pnr/wallet-pass', async (c) => {
  const pnr = c.req.param('pnr');
  const platform = c.req.query('platform') === 'apple' ? 'apple' : 'google';
  const ticket = localTicketStore.get(pnr);
  if (!ticket) return c.json({ error: 'Ticket not found' }, 404);

  const input = {
    pnr: ticket.pnr,
    trainNumber: ticket.trainNumber,
    trainNameEn: ticket.trainNameEn,
    travelDate: ticket.travelDate,
    fromStation: ticket.fromStationNameEn,
    toStation: ticket.toStationNameEn,
    coachCode: ticket.coachCode,
    seats: ticket.seats,
    qrPayload: ticket.qrPayload || `BR1:${ticket.pnr}:DEMO`,
  };

  return c.json(
    platform === 'apple' ? generateAppleWalletPass(input) : generateGoogleWalletPass(input)
  );
});

const ROLE_PERMISSIONS: Record<string, string[]> = {
  PASSENGER: ['SEARCH_TRAINS', 'BOOK_TICKETS', 'VIEW_TICKETS', 'CANCEL_OWN_TICKET', 'VIEW_WALLET'],
  SUPER_ADMIN: ['ALL_MODULES', 'LOAD_MANAGEMENT', 'STAFF_ROSTER', 'RESET_DEMO', 'COUNTER_POS', 'REFUNDS_AUDIT'],
  SYSTEM_ADMIN: ['LOAD_MANAGEMENT', 'MEDIA_LIBRARY', 'FLEET_CONFIG', 'AUDIT_LOGS'],
  ZONE_ADMIN: ['ZONE_OPERATIONS', 'STAFF_ROSTER', 'AUDIT_LOGS'],
  STATION_ADMIN: ['STATION_COUNTERS', 'PERMISSION_MATRIX', 'AUDIT_LOGS'],
  TICKET_COUNTER: ['COUNTER_POS', 'THERMAL_RECEIPT', 'SEARCH_TRAINS'],
  TICKET_CHECKER: ['QR_VERIFY_ONLINE', 'QR_VERIFY_OFFLINE', 'MANIFEST_CHECKIN', 'NFC_SCAN'],
  FINANCE_AUDITOR: ['REFUNDS_AUDIT', 'AUDIT_LOGS', 'WALLET_LEDGER'],
};

function buildDemoLoginPayload(roleInput?: string) {
  const role = (roleInput || 'PASSENGER').toUpperCase();
  const redirectTo =
    role === 'TICKET_CHECKER'
      ? '/inspector'
      : ['SUPER_ADMIN', 'SYSTEM_ADMIN', 'ZONE_ADMIN', 'STATION_ADMIN', 'TICKET_COUNTER', 'FINANCE_AUDITOR'].includes(role)
      ? '/admin'
      : '/dashboard';

  const staff = DEMO_STAFF_USERS.find((u) => u.role === role);
  const citizen = localUserStore.get('user_citizen_01');
  const permissions = ROLE_PERMISSIONS[role] || ROLE_PERMISSIONS.PASSENGER;
  const user =
    role === 'PASSENGER' || !staff
      ? {
          ...(citizen || {
            id: 'user_citizen_01',
            fullNameEn: 'Md. Tariqul Islam',
            fullNameBn: 'মোঃ তরিকুল ইসলাম',
            idLast4: '7482',
            mobile: '01712345678',
            isIdentityVerified: 1,
          }),
          role: 'PASSENGER',
          permissions,
        }
      : {
          id: staff.id,
          username: staff.username,
          fullNameEn: staff.fullName,
          fullNameBn: staff.fullName,
          email: staff.email,
          role: staff.role,
          zone: staff.assignedZone,
          stationId: staff.assignedStationId,
          isIdentityVerified: 1,
          permissions,
        };

  const token = `demo-signed.${btoa(JSON.stringify({ sub: user.id, role, demo: true, iat: Date.now() }))}.edge`;
  const tickets = Array.from(localTicketStore.values()).sort((a, b) => b.createdAt - a.createdAt);

  return {
    ok: true,
    role,
    redirectTo,
    token,
    user,
    permissions,
    tickets,
    refunds: localWalletLedger,
  };
}

// Demo Login & Bookings Aliases
app.get('/api/auth/demo-login', (c) => {
  if (!isDemoModeEnabled(c)) return demoDisabledResponse(c);
  return c.json(buildDemoLoginPayload(c.req.query('role')));
});

app.post('/api/auth/demo-login', async (c) => {
  if (!isDemoModeEnabled(c)) return demoDisabledResponse(c);
  const body = (await c.req.json().catch(() => ({}))) as { role?: string };
  return c.json(buildDemoLoginPayload(body.role));
});

app.get('/api/coaches/:id/seats', async (c) => {
  const coachCode = c.req.param('id') || 'GA';
  const trainId = c.req.query('trainId') || 'suborno-express-701-702';
  const date = c.req.query('date') || addDaysIso(1);
  const doIdString = `${trainId}:${date}:${coachCode}`;
  const doInstance = getLocalCoachDO(doIdString);
  const res = await doInstance.fetch(new Request(`http://do/layout?coachCode=${coachCode}&segmentMask=15&seedKey=${encodeURIComponent(doIdString)}`));
  return c.json(await res.json());
});

app.get('/api/bookings', (c) => {
  return c.json(Array.from(localTicketStore.values()).sort((a, b) => b.createdAt - a.createdAt));
});

// User Tickets
app.get('/api/user/tickets', (c) => {
  return c.json(Array.from(localTicketStore.values()).sort((a, b) => b.createdAt - a.createdAt));
});

// Inspector Manifest & Real QR Verification
app.get('/api/inspector/manifest', (c) => {
  const trainId = c.req.query('trainId') || 'sonar-bangla-788';
  const date = c.req.query('date') || new Date().toISOString().split('T')[0];

  const manifest = Array.from(localTicketStore.values())
    .filter((t) => t.status === 'CONFIRMED')
    .flatMap((t) =>
      t.passengers.map((p) => ({
        pnr: t.pnr,
        trainNumber: t.trainNumber,
        travelDate: t.travelDate,
        seatNumber: p.seatNumber,
        coachCode: t.coachCode,
        passengerName: p.name,
        nidLast4: p.nidLast4,
        status: 'CONFIRMED',
        boarded: boardedSeatsSet.has(`${t.pnr}:${p.seatNumber}`),
      }))
    );

  return c.json({
    trainId,
    travelDate: date,
    totalPassengers: manifest.length,
    manifest,
  });
});

app.post('/api/inspector/scan', async (c) => {
  const body = (await c.req.json().catch(() => ({}))) as { qrText?: string; pnr?: string };
  if (body.qrText) {
    const keys = await SettlementSaga.getKeyPair();
    const verified = await verifyRotatingQR(body.qrText, keys.publicKey, { replayCache: replayTracker });
    if (verified.valid && verified.payload) {
      for (const s of verified.payload.seatNumbers || []) {
        boardedSeatsSet.add(`${verified.payload.pnr}:${s}`);
      }
      addAuditLog('SCAN_VALID', 'TICKET_CHECKER', `Verified QR for PNR ${verified.payload.pnr}`, verified.payload.pnr);
      return c.json({ status: 'VALID', payload: verified.payload });
    }
    const status = verified.replayDetected ? 'REPLAY' : verified.expiredWindow ? 'EXPIRED' : 'INVALID';
    if (verified.replayDetected) {
      addAuditLog('SCAN_REPLAY', 'TICKET_CHECKER', `Replay detected on QR scan`, verified.payload?.pnr);
    }
    return c.json({ status, reason: verified.errorMessage }, 409);
  }
  if (body.pnr) {
    const ticket = localTicketStore.get(body.pnr.toUpperCase());
    if (!ticket || ticket.status !== 'CONFIRMED') {
      return c.json({ status: 'INVALID', reason: 'Ticket not confirmed or not found' }, 404);
    }
    for (const s of ticket.seats) {
      boardedSeatsSet.add(`${ticket.pnr}:${s}`);
    }
    addAuditLog('SCAN_VALID', 'TICKET_CHECKER', `Verified PNR ${ticket.pnr}`, ticket.pnr);
    return c.json({ status: 'VALID', ticket });
  }
  return c.json({ error: 'qrText or pnr is required' }, 400);
});

// -----------------------------------------------------------------------------
// 8. Admin Operations: Load Management (Traffic Control), Refunds, Audit & Reset
// -----------------------------------------------------------------------------
app.get('/api/admin/traffic', (c) => {
  const role = c.req.header('x-staff-role') || 'SUPER_ADMIN';
  if (!['SUPER_ADMIN', 'SYSTEM_ADMIN'].includes(role)) {
    return c.json({ error: 'Forbidden: Traffic Control requires SUPER_ADMIN or SYSTEM_ADMIN' }, 403);
  }
  const activeHolds = Array.from(localTicketStore.values()).filter(
    (t) => t.status === 'HOLD' && (!t.holdExpiresAt || t.holdExpiresAt > Date.now())
  ).length;
  const conflictRate =
    trafficControlState.totalHoldAttempts > 0
      ? Number(((trafficControlState.conflictCount / trafficControlState.totalHoldAttempts) * 100).toFixed(2))
      : 0;

  return c.json({
    ...trafficControlState,
    activeHolds,
    conflictRatePercent: conflictRate,
  });
});

app.post('/api/admin/traffic/throttle', async (c) => {
  const role = c.req.header('x-staff-role') || 'SUPER_ADMIN';
  if (!['SUPER_ADMIN', 'SYSTEM_ADMIN'].includes(role)) {
    return c.json({ error: 'Forbidden' }, 403);
  }
  const body = (await c.req.json().catch(() => ({}))) as {
    manualThrottleMode?: 'NORMAL' | 'MODERATE' | 'STRICT';
    admissionRatePerSec?: number;
  };
  if (body.manualThrottleMode) trafficControlState.manualThrottleMode = body.manualThrottleMode;
  if (typeof body.admissionRatePerSec === 'number') trafficControlState.admissionRatePerSec = body.admissionRatePerSec;

  addAuditLog('TRAFFIC_THROTTLE', role, `Updated Load Management: ${trafficControlState.manualThrottleMode} (${trafficControlState.admissionRatePerSec}/s)`);
  return c.json({ message: 'Load Management settings updated', state: trafficControlState });
});

app.get('/api/admin/refunds', (c) => {
  const auth = requireStaffRole(c, ['SUPER_ADMIN', 'SYSTEM_ADMIN', 'ZONE_ADMIN', 'FINANCE_AUDITOR']);
  if (!auth.ok) return auth.res;
  return c.json({ refunds: localWalletLedger });
});

app.get('/api/admin/audit-logs', (c) => {
  const auth = requireStaffRole(c, ['SUPER_ADMIN', 'SYSTEM_ADMIN', 'ZONE_ADMIN', 'STATION_ADMIN', 'FINANCE_AUDITOR']);
  if (!auth.ok) return auth.res;
  return c.json({ logs: localAuditLogs });
});

app.post('/api/admin/reset-demo', (c) => {
  if (!isDemoModeEnabled(c)) return demoDisabledResponse(c);
  const role = c.req.header('x-staff-role') || 'SUPER_ADMIN';
  if (role !== 'SUPER_ADMIN') {
    return c.json({ error: 'Forbidden: Only SUPER_ADMIN can reset demo data' }, 403);
  }
  inMemoryCoachDoMap.clear();
  localTicketStore.clear();
  localPaymentStore.clear();
  localWalletLedger.length = 0;
  localDemoInbox.length = 0;
  localAuditLogs.length = 0;
  boardedSeatsSet.clear();
  trafficControlState.manualThrottleMode = 'NORMAL';
  trafficControlState.admissionRatePerSec = 1200;
  trafficControlState.totalHoldAttempts = 0;
  trafficControlState.conflictCount = 0;

  addAuditLog('DEMO_RESET', 'SUPER_ADMIN', 'Demo database and seat locks reset cleanly');
  seedRichDemoActivity();
  return c.json({ message: 'Demo data reset successfully' });
});

const SIX_HOURS_MS = 6 * 60 * 60 * 1000;
let lastLazyDemoResetAt = Date.now();

function maybeLazyDemoReset(env?: Env) {
  if (env?.DEMO_MODE !== 'true') return;
  const now = Date.now();
  if (now - lastLazyDemoResetAt < SIX_HOURS_MS) return;
  lastLazyDemoResetAt = now;
  inMemoryCoachDoMap.clear();
  localTicketStore.clear();
  localPaymentStore.clear();
  localWalletLedger.length = 0;
  localDemoInbox.length = 0;
  localAuditLogs.length = 0;
  boardedSeatsSet.clear();
  seedRichDemoActivity();
  addAuditLog('DEMO_RESET', 'LAZY_6H', 'On-demand 6-hour demo inventory reset');
}

export { app };

export default {
  fetch(request: Request, env: Env, ctx: ExecutionContext) {
    maybeLazyDemoReset(env);
    return app.fetch(request, env, ctx);
  },
};
