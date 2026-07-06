/**
 * Centralized API Configuration Module
 * Used across web-pwa, admin-console, inspector-app, desktop-tauri, and mobile-capacitor.
 */

const STORAGE_KEY = 'rail_bd_api_url';
const DEFAULT_PORT = 8787;
const DEFAULT_PATH = '/api';

export function isTauri(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.location.protocol === 'tauri:' ||
    (window as unknown as { __TAURI__?: unknown }).__TAURI__ !== undefined ||
    navigator.userAgent.includes('Tauri')
  );
}

export function isCapacitor(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    (window as unknown as { Capacitor?: unknown }).Capacitor !== undefined ||
    navigator.userAgent.includes('Capacitor')
  );
}

export function isNativeApp(): boolean {
  return isTauri() || isCapacitor();
}

export function getStoredApiUrl(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved && /^https?:\/\/.+/i.test(saved.trim())) {
      return saved.trim().replace(/\/+$/, '');
    }
  } catch {}
  return null;
}

export function saveApiUrl(url: string): void {
  if (typeof window === 'undefined') return;
  try {
    if (!/^https?:\/\/.+/i.test(url.trim())) {
      throw new Error(`Invalid API URL "${url}". Expected http(s)://host[:port]/api`);
    }
    localStorage.setItem(STORAGE_KEY, url.trim().replace(/\/+$/, ''));
  } catch {}
}

export function clearApiUrl(): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {}
}

export function getDefaultApiBaseUrl(): string {
  if (typeof window !== 'undefined') {
    const host = window.location?.hostname || 'localhost';
    return `http://${host}:${DEFAULT_PORT}${DEFAULT_PATH}`;
  }
  return `http://localhost:${DEFAULT_PORT}${DEFAULT_PATH}`;
}

export function getApiBaseUrl(envOverride?: string): string {
  const fromEnv = (envOverride || '').trim();
  if (fromEnv) {
    if (!/^https?:\/\/.+/i.test(fromEnv)) {
      throw new Error(`Invalid VITE_API_URL "${fromEnv}". Expected http(s)://host[:port]/api`);
    }
    return fromEnv.replace(/\/+$/, '');
  }

  const stored = getStoredApiUrl();
  if (stored) {
    return stored;
  }

  return getDefaultApiBaseUrl();
}

export class ApiUnreachableError extends Error {
  readonly code = 'API_UNREACHABLE';
  readonly messageBn = 'সার্ভারে সংযোগ করা যাচ্ছে না';
  readonly messageEn = 'Cannot reach server';

  constructor(detail?: string) {
    super(detail || 'Cannot reach server');
    this.name = 'ApiUnreachableError';
  }
}

export class ApiHttpError extends Error {
  readonly status: number;
  readonly code: string;
  readonly messageBn: string;
  readonly messageEn: string;

  constructor(status: number, code: string, messageBn: string, messageEn: string) {
    super(messageEn);
    this.name = 'ApiHttpError';
    this.status = status;
    this.code = code;
    this.messageBn = messageBn;
    this.messageEn = messageEn;
  }
}
