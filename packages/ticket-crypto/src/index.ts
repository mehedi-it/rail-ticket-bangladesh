/**
 * Ticket Cryptography & Offline Verification Package
 * Utilizes standard Web Crypto Ed25519 with 30-second rotating TOTP nonces
 * and scan-replay protection.
 */

export interface TicketSigningPayload {
  pnr: string;
  trainNumber: string;
  travelDate: string; // "YYYY-MM-DD"
  fromStation: string;
  toStation: string;
  coachCode: string;
  seatNumbers: string[];
  passengerNidLast4: string[];
  timeWindow: number; // Unix timestamp floored to 30-sec interval
  nonce: string; // 8-char random hex
}

export interface TicketVerificationReport {
  valid: boolean;
  expiredWindow: boolean;
  replayDetected: boolean;
  payload?: TicketSigningPayload;
  errorMessage?: string;
  verifiedAt: number;
}

// Convert ArrayBuffer to URL-safe Base64
export function bufferToBase64(buf: ArrayBuffer | Uint8Array): string {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

// Convert Base64 URL-safe to Uint8Array
export function base64ToBuffer(b64: string): Uint8Array {
  let standard = b64.replace(/-/g, '+').replace(/_/g, '/');
  while (standard.length % 4) {
    standard += '=';
  }
  const binary = atob(standard);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/**
 * Generate a new Ed25519 KeyPair
 */
export async function generateEd25519KeyPair(): Promise<CryptoKeyPair> {
  return await crypto.subtle.generateKey('Ed25519', true, ['sign', 'verify']);
}

/**
 * Export public key to base64 SPKI
 */
export async function exportPublicKey(key: CryptoKey): Promise<string> {
  const exported = await crypto.subtle.exportKey('spki', key);
  return bufferToBase64(exported);
}

/**
 * Export private key to base64 PKCS8
 */
export async function exportPrivateKey(key: CryptoKey): Promise<string> {
  const exported = await crypto.subtle.exportKey('pkcs8', key);
  return bufferToBase64(exported);
}

/**
 * Import public key from base64 SPKI
 */
export async function importPublicKey(b64: string): Promise<CryptoKey> {
  const buffer = base64ToBuffer(b64);
  return await crypto.subtle.importKey(
    'spki',
    buffer as unknown as BufferSource,
    { name: 'Ed25519' },
    true,
    ['verify']
  );
}

/**
 * Import private key from base64 PKCS8
 */
export async function importPrivateKey(b64: string): Promise<CryptoKey> {
  const buffer = base64ToBuffer(b64);
  return await crypto.subtle.importKey(
    'pkcs8',
    buffer as unknown as BufferSource,
    { name: 'Ed25519' },
    true,
    ['sign']
  );
}

/**
 * Canonical JSON serialization for tamper-proof signatures
 */
function canonicalizePayload(payload: TicketSigningPayload): Uint8Array {
  const normalized = `${payload.pnr}|${payload.trainNumber}|${payload.travelDate}|${payload.fromStation}|${payload.toStation}|${payload.coachCode}|${payload.seatNumbers.sort().join(',')}|${payload.passengerNidLast4.sort().join(',')}|${payload.timeWindow}|${payload.nonce}`;
  return new TextEncoder().encode(normalized);
}

/**
 * Signs a ticket payload with Ed25519 private key
 */
export async function signTicket(
  payload: TicketSigningPayload,
  privateKey: CryptoKey
): Promise<string> {
  const canonical = canonicalizePayload(payload);
  const sig = await crypto.subtle.sign('Ed25519', privateKey, canonical as unknown as BufferSource);
  return bufferToBase64(sig);
}

/**
 * Verifies a ticket payload with Ed25519 public key
 */
export async function verifyTicketSignature(
  payload: TicketSigningPayload,
  signatureBase64: string,
  publicKey: CryptoKey
): Promise<boolean> {
  try {
    const canonical = canonicalizePayload(payload);
    const sig = base64ToBuffer(signatureBase64);
    return await crypto.subtle.verify('Ed25519', publicKey, sig as unknown as BufferSource, canonical as unknown as BufferSource);
  } catch {
    return false;
  }
}

/**
 * Current 30-second time window index
 */
export function getCurrentTimeWindow(nowMs: number = Date.now(), windowSeconds: number = 30): number {
  return Math.floor(nowMs / (windowSeconds * 1000));
}

/**
 * Generates compact signed QR code string
 */
export async function generateRotatingQR(
  data: {
    pnr: string;
    trainNumber: string;
    travelDate: string;
    fromStation: string;
    toStation: string;
    coachCode: string;
    seatNumbers: string[];
    passengerNidLast4: string[];
  },
  privateKey: CryptoKey,
  nowMs: number = Date.now()
): Promise<{ qrText: string; timeWindow: number; nonce: string; signature: string }> {
  const timeWindow = getCurrentTimeWindow(nowMs, 30);
  const nonceBytes = new Uint8Array(4);
  crypto.getRandomValues(nonceBytes);
  const nonce = Array.from(nonceBytes).map((b) => b.toString(16).padStart(2, '0')).join('');

  const payload: TicketSigningPayload = {
    ...data,
    timeWindow,
    nonce,
  };

  const signature = await signTicket(payload, privateKey);

  // Compact format for high-density QR scanning:
  // "BR1:<PNR>:<TRAIN>:<DATE>:<FROM>:<TO>:<COACH>:<SEATS>:<NID4>:<TW>:<NONCE>:<SIG>"
  const qrText = [
    'BR1',
    payload.pnr,
    payload.trainNumber,
    payload.travelDate,
    payload.fromStation,
    payload.toStation,
    payload.coachCode,
    payload.seatNumbers.join(','),
    payload.passengerNidLast4.join(','),
    payload.timeWindow.toString(),
    payload.nonce,
    signature,
  ].join(':');

  return { qrText, timeWindow, nonce, signature };
}

/**
 * Parses and verifies compact rotating QR format
 */
export async function verifyRotatingQR(
  qrText: string,
  publicKey: CryptoKey,
  options?: {
    allowSkewWindows?: number; // default allows +/- 1 window (60s total margin)
    replayCache?: ScanAntiReplayTracker;
    nowMs?: number;
  }
): Promise<TicketVerificationReport> {
  const now = options?.nowMs ?? Date.now();
  const allowSkew = options?.allowSkewWindows ?? 1;

  if (!qrText.startsWith('BR1:')) {
    return {
      valid: false,
      expiredWindow: false,
      replayDetected: false,
      errorMessage: 'Invalid QR format. Not a Bangladesh Railway official boarding pass.',
      verifiedAt: now,
    };
  }

  const parts = qrText.split(':');
  if (parts.length !== 12) {
    return {
      valid: false,
      expiredWindow: false,
      replayDetected: false,
      errorMessage: 'Malformed ticket QR payload structure.',
      verifiedAt: now,
    };
  }

  const [
    ,
    pnr,
    trainNumber,
    travelDate,
    fromStation,
    toStation,
    coachCode,
    seatsStr,
    nid4Str,
    twStr,
    nonce,
    signature,
  ] = parts;

  const qrWindow = parseInt(twStr, 10);
  const currentWindow = getCurrentTimeWindow(now, 30);

  // Check 30-sec window freshness
  const windowDiff = Math.abs(currentWindow - qrWindow);
  if (windowDiff > allowSkew) {
    return {
      valid: false,
      expiredWindow: true,
      replayDetected: false,
      errorMessage: `QR code has expired. Window age is ${windowDiff * 30}s (max allowed 60s). Please refresh passenger screen.`,
      verifiedAt: now,
    };
  }

  const payload: TicketSigningPayload = {
    pnr,
    trainNumber,
    travelDate,
    fromStation,
    toStation,
    coachCode,
    seatNumbers: seatsStr.split(','),
    passengerNidLast4: nid4Str.split(','),
    timeWindow: qrWindow,
    nonce,
  };

  // Anti-replay protection check
  if (options?.replayCache) {
    const isReplay = options.replayCache.isReplayed(pnr, nonce, qrWindow);
    if (isReplay) {
      return {
        valid: false,
        expiredWindow: false,
        replayDetected: true,
        payload,
        errorMessage: `Duplicate scan detected! Ticket ${pnr} with nonce ${nonce} has already been verified on this coach.`,
        verifiedAt: now,
      };
    }
    options.replayCache.recordScan(pnr, nonce, qrWindow);
  }

  // Cryptographic Ed25519 verification
  const signatureValid = await verifyTicketSignature(payload, signature, publicKey);
  if (!signatureValid) {
    return {
      valid: false,
      expiredWindow: false,
      replayDetected: false,
      payload,
      errorMessage: 'Digital signature mismatch! Ticket could be forged or altered.',
      verifiedAt: now,
    };
  }

  return {
    valid: true,
    expiredWindow: false,
    replayDetected: false,
    payload,
    verifiedAt: now,
  };
}

/**
 * Scan Nonce Anti-Replay Tracker
 * Holds scanned (pnr + nonce + window) tuples with expiration to prevent screenshot sharing.
 */
export class ScanAntiReplayTracker {
  private scannedEntries = new Map<string, number>();

  isReplayed(pnr: string, nonce: string, window: number): boolean {
    const key = `${pnr}:${window}:${nonce}`;
    return this.scannedEntries.has(key);
  }

  recordScan(pnr: string, nonce: string, window: number): void {
    const key = `${pnr}:${window}:${nonce}`;
    this.scannedEntries.set(key, Date.now());
    // Auto-clean records older than 10 minutes
    if (this.scannedEntries.size > 2000) {
      const cutoff = Date.now() - 10 * 60 * 1000;
      for (const [k, v] of this.scannedEntries.entries()) {
        if (v < cutoff) {
          this.scannedEntries.delete(k);
        }
      }
    }
  }

  clear(): void {
    this.scannedEntries.clear();
  }
}

// Built-in Official Bangladesh Railway Sandbox KeyPair (for offline demo & tests)
export const OFFICIAL_DEMO_PUBLIC_KEY_B64 =
  'MCowBQYDK2VwAyEAX5lD7rS4r7W1U7xY8E12mP9A0K2R3V4B5N6M7Q8W9E0';

export * from './wallet-pass';
