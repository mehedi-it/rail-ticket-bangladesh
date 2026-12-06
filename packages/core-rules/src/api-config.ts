/**
 * Centralized API Configuration Module
 * Used across web-pwa, admin-console, inspector-app, desktop-tauri, and mobile-capacitor.
 */

export function isNativeApp(): boolean {
  if (typeof window === 'undefined') return false;
  return '__TAURI_INTERNALS__' in window || 'Capacitor' in window;
}

export function getStoredApiUrl(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return localStorage.getItem('rail_bd_api_url');
  } catch {
    return null;
  }
}

export function saveApiUrl(url: string): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem('rail_bd_api_url', url.trim().replace(/\/+$/, ''));
  } catch {}
}

export function getDefaultApiBaseUrl(): string {
  if (typeof window !== 'undefined') {
    const host = window.location?.hostname || 'localhost';
    if (host === 'localhost' || host === '127.0.0.1') {
      return `http://${host}:8787/api`;
    }
    return '/api';
  }
  return 'http://localhost:8787/api';
}

export function getApiBaseUrl(envOverride?: string): string {
  const fromEnv = (envOverride || '').trim();
  if (fromEnv) {
    if (!/^https?:\/\/.+/i.test(fromEnv) && !fromEnv.startsWith('/')) {
      throw new Error(`Invalid VITE_API_URL "${fromEnv}". Expected http(s)://host[:port]/api or /api`);
    }
    return fromEnv.replace(/\/+$/, '');
  }

  if (typeof window !== 'undefined') {
    try {
      const saved = localStorage.getItem('rail_bd_api_url');
      if (saved && (/^https?:\/\/.+/i.test(saved.trim()) || saved.trim().startsWith('/'))) {
        return saved.trim().replace(/\/+$/, '');
      }
    } catch {}

    const host = window.location?.hostname || 'localhost';
    const isLocalHost = host === 'localhost' || host === '127.0.0.1';
    if (isLocalHost) {
      return `http://${host}:8787/api`;
    }
    // Production / hosted HTTPS origin (e.g. *.workers.dev): always use same-origin /api
    return '/api';
  }

  return 'http://localhost:8787/api';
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
