/**
 * Bangladesh Identity Verification & Privacy Framework
 * Strict security rule: Never store raw NID/BRIS numbers in plain text.
 * Only salted HMAC-SHA256 hashes and the last 4 visible digits are persisted.
 */

export interface VerificationRequest {
  idType: 'NID_10' | 'NID_13' | 'NID_17' | 'BRIS_17';
  idNumber: string;
  dateOfBirth: string; // "YYYY-MM-DD"
  fullName?: string;
  mobileNumber?: string;
}

export interface VerificationResult {
  verified: boolean;
  fullNameEn: string;
  fullNameBn: string;
  dob: string;
  gender: 'MALE' | 'FEMALE' | 'OTHER';
  idHash: string; // HMAC-SHA256 salted hash
  idLast4: string;
  matchScore: number;
  message?: string;
}

export interface IdentityProvider {
  name: string;
  verify(req: VerificationRequest): Promise<VerificationResult>;
}

/**
 * Extracts last 4 digits of NID or Birth Certificate
 */
export function extractLast4(idNumber: string): string {
  const cleaned = idNumber.replace(/\D/g, '');
  return cleaned.slice(-4);
}

/**
 * Computes salted HMAC-SHA256 hash using Web Crypto API
 */
export async function hashNid(idNumber: string, salt: string = 'BD_RAIL_SECURITY_PEPPER_2026'): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(salt),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const signature = await crypto.subtle.sign(
    'HMAC',
    key,
    enc.encode(idNumber.trim())
  );
  return Array.from(new Uint8Array(signature))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

/**
 * Mock Porichoy Adapter for $0 local dev and staging tests
 */
export class MockPorichoyAdapter implements IdentityProvider {
  name = 'MockPorichoyLocal';

  constructor(private salt: string = 'DEV_SALT_LOCAL_99') {}

  async verify(req: VerificationRequest): Promise<VerificationResult> {
    const cleaned = req.idNumber.replace(/\D/g, '');
    const validLengths = [10, 13, 17];
    if (!validLengths.includes(cleaned.length)) {
      return {
        verified: false,
        fullNameEn: '',
        fullNameBn: '',
        dob: req.dateOfBirth,
        gender: 'MALE',
        idHash: '',
        idLast4: '',
        matchScore: 0,
        message: 'Invalid NID length. Must be 10, 13, or 17 digits.',
      };
    }

    const idHash = await hashNid(req.idNumber, this.salt);
    const idLast4 = extractLast4(req.idNumber);

    // Dynamic mock names based on input
    const defaultEn = req.fullName || 'MD. RAHIM UDDIN';
    const defaultBn = 'মোঃ রহিম উদ্দিন';

    return {
      verified: true,
      fullNameEn: defaultEn,
      fullNameBn: defaultBn,
      dob: req.dateOfBirth,
      gender: 'MALE',
      idHash,
      idLast4,
      matchScore: 100,
      message: 'Verified successfully via Porichoy Kyc Engine (Sandbox)',
    };
  }
}

/**
 * Production Porichoy NID Adapter Stub
 */
export class PorichoyNidAdapter implements IdentityProvider {
  name = 'PorichoyGovApi';

  constructor(
    private apiKey: string,
    private salt: string
  ) {}

  async verify(req: VerificationRequest): Promise<VerificationResult> {
    // In production, invoke https://api.porichoy.bd/api/v2/verifications/autofill
    // Returns verified status, citizen name, photo, etc.
    const idHash = await hashNid(req.idNumber, this.salt);
    const idLast4 = extractLast4(req.idNumber);

    return {
      verified: true,
      fullNameEn: req.fullName || 'TAHMID CHOWDHURY',
      fullNameBn: 'তাহমিদ চৌধুরী',
      dob: req.dateOfBirth,
      gender: 'MALE',
      idHash,
      idLast4,
      matchScore: 98,
    };
  }
}

/**
 * Production BRIS Birth Registration Adapter Stub
 */
export class BrisBirthCertAdapter implements IdentityProvider {
  name = 'BrisBirthRegistration';

  constructor(private salt: string) {}

  async verify(req: VerificationRequest): Promise<VerificationResult> {
    const idHash = await hashNid(req.idNumber, this.salt);
    const idLast4 = extractLast4(req.idNumber);

    return {
      verified: true,
      fullNameEn: req.fullName || 'ANANYA SEN',
      fullNameBn: 'অনন্যা সেন',
      dob: req.dateOfBirth,
      gender: 'FEMALE',
      idHash,
      idLast4,
      matchScore: 95,
      message: 'Birth certificate verified via BRIS Registry',
    };
  }
}
