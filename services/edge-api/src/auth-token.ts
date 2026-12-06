export interface AuthTokenClaims {
  sub: string;
  role: string;
  staffId?: string;
  stationId?: string;
  zone?: string;
  iat: number;
  exp: number;
}

let ephemeralProcessSecret: string | null = null;

export function getAuthSecret(env?: { AUTH_SECRET?: string; ENVIRONMENT?: string }): string {
  if (env?.AUTH_SECRET && env.AUTH_SECRET.length >= 16) {
    return env.AUTH_SECRET;
  }
  const nodeEnvSecret = typeof process !== 'undefined' ? process.env?.AUTH_SECRET : undefined;
  if (nodeEnvSecret && nodeEnvSecret.length >= 16) {
    return nodeEnvSecret;
  }
  // Never hardcode a static secret; only allow an ephemeral per-process secret in local/test runtimes
  if (typeof process !== 'undefined' && env?.ENVIRONMENT !== 'production') {
    if (!ephemeralProcessSecret) {
      const bytes = new Uint8Array(32);
      crypto.getRandomValues(bytes);
      ephemeralProcessSecret = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
    }
    return ephemeralProcessSecret;
  }
  throw new Error('AUTH_SECRET binding is not configured');
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function fromBase64Url(input: string): Uint8Array {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((input.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function importHmacKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify']
  );
}

export async function signAuthToken(
  claims: Omit<AuthTokenClaims, 'iat' | 'exp'>,
  secret: string,
  ttlSeconds = 3600
): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  const fullClaims: AuthTokenClaims = {
    ...claims,
    iat: now,
    exp: now + ttlSeconds,
  };
  const headerB64 = toBase64Url(new TextEncoder().encode(JSON.stringify({ alg: 'HS256', typ: 'JWT' })));
  const payloadB64 = toBase64Url(new TextEncoder().encode(JSON.stringify(fullClaims)));
  const signingInput = `${headerB64}.${payloadB64}`;
  const key = await importHmacKey(secret);
  const sigBuf = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(signingInput));
  const sigB64 = toBase64Url(new Uint8Array(sigBuf));
  return `${signingInput}.${sigB64}`;
}

export async function verifyAuthToken(
  authHeader: string | undefined,
  secret: string
): Promise<{ ok: true; claims: AuthTokenClaims } | { ok: false; status: 401; error: string }> {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return { ok: false, status: 401, error: 'Missing or invalid Authorization Bearer token' };
  }
  const token = authHeader.slice(7).trim();
  const parts = token.split('.');
  if (parts.length !== 3) {
    return { ok: false, status: 401, error: 'Malformed token' };
  }
  const [headerB64, payloadB64, sigB64] = parts;
  try {
    const key = await importHmacKey(secret);
    const sigBytes = fromBase64Url(sigB64);
    const valid = await crypto.subtle.verify(
      'HMAC',
      key,
      sigBytes.buffer as ArrayBuffer,
      new TextEncoder().encode(`${headerB64}.${payloadB64}`)
    );
    if (!valid) {
      return { ok: false, status: 401, error: 'Invalid token signature' };
    }
    const claims = JSON.parse(new TextDecoder().decode(fromBase64Url(payloadB64))) as AuthTokenClaims;
    const now = Math.floor(Date.now() / 1000);
    if (!claims.exp || claims.exp <= now) {
      return { ok: false, status: 401, error: 'Token expired' };
    }
    if (!claims.sub || !claims.role) {
      return { ok: false, status: 401, error: 'Missing required token claims' };
    }
    return { ok: true, claims };
  } catch {
    return { ok: false, status: 401, error: 'Token verification failed' };
  }
}

export function checkRoleScope(
  claims: AuthTokenClaims,
  opts?: { zone?: string; stationId?: string; userId?: string }
): { ok: true } | { ok: false; error: string } {
  if (claims.role === 'ZONE_ADMIN' && opts?.zone && claims.zone && claims.zone !== 'ALL' && claims.zone !== opts.zone) {
    return { ok: false, error: `Forbidden: ZONE_ADMIN (${claims.zone}) cannot access zone ${opts.zone}` };
  }
  if (
    (claims.role === 'STATION_ADMIN' || claims.role === 'TICKET_COUNTER') &&
    opts?.stationId &&
    claims.stationId &&
    claims.stationId !== opts.stationId
  ) {
    return { ok: false, error: `Forbidden: ${claims.role} (${claims.stationId}) cannot access station ${opts.stationId}` };
  }
  if (claims.role === 'PASSENGER' && opts?.userId && claims.sub !== opts.userId) {
    return { ok: false, error: 'Forbidden: PASSENGER can only access their own records' };
  }
  return { ok: true };
}
