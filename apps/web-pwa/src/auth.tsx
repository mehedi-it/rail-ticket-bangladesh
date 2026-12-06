import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { getApiBaseUrl } from '@rail-bd/core-rules';

export const STAFF_ADMIN_ROLES = [
  'SUPER_ADMIN',
  'SYSTEM_ADMIN',
  'ZONE_ADMIN',
  'STATION_ADMIN',
  'TICKET_COUNTER',
  'FINANCE_AUDITOR',
] as const;

export type StaffAdminRole = (typeof STAFF_ADMIN_ROLES)[number];

export interface DemoRoleMeta {
  role: string;
  nameBn: string;
  nameEn: string;
  username: string;
  route: '/dashboard' | '/admin' | '/inspector';
}

export const ALL_DEMO_ROLES: DemoRoleMeta[] = [
  { role: 'PASSENGER', nameBn: 'যাত্রী (মোঃ তরিকুল ইসলাম)', nameEn: 'Passenger (Md. Tariqul Islam)', username: 'citizen_01', route: '/dashboard' },
  { role: 'SUPER_ADMIN', nameBn: 'সুপার অ্যাডমিন', nameEn: 'Super Admin', username: 'superadmin', route: '/admin' },
  { role: 'SYSTEM_ADMIN', nameBn: 'সিস্টেম অ্যাডমিন', nameEn: 'System Admin', username: 'sysadmin', route: '/admin' },
  { role: 'ZONE_ADMIN', nameBn: 'জোন অ্যাডমিন', nameEn: 'Zone Admin', username: 'zoneadmin_east', route: '/admin' },
  { role: 'STATION_ADMIN', nameBn: 'স্টেশন অ্যাডমিন', nameEn: 'Station Admin', username: 'station_dhaka', route: '/admin' },
  { role: 'TICKET_COUNTER', nameBn: 'টিকিট কাউন্টার (POS)', nameEn: 'Ticket Counter (POS)', username: 'counter_kamalapur_01', route: '/admin' },
  { role: 'TICKET_CHECKER', nameBn: 'টিটিই পরিদর্শক', nameEn: 'TTE Ticket Checker', username: 'tte_suborno_01', route: '/inspector' },
  { role: 'FINANCE_AUDITOR', nameBn: 'ফাইন্যান্স অডিটর', nameEn: 'Finance Auditor', username: 'auditor_hq', route: '/admin' },
];

export function getDashboardRouteForRole(role?: string | null): '/dashboard' | '/admin' | '/inspector' {
  if (!role || role === 'PASSENGER') return '/dashboard';
  if (role === 'TICKET_CHECKER') return '/inspector';
  if ((STAFF_ADMIN_ROLES as readonly string[]).includes(role)) return '/admin';
  return '/dashboard';
}

export interface AuthUserProfile {
  id: string;
  username?: string;
  fullNameEn: string;
  fullNameBn: string;
  idLast4?: string;
  mobile?: string;
  role: string;
  zone?: string;
  stationId?: string;
  permissions?: string[];
  isIdentityVerified?: number;
}

interface AuthContextValue {
  user: AuthUserProfile | null;
  token: string | null;
  activeRole: string | null;
  isDemoMode: boolean;
  loginWithDemoRole: (role: string) => Promise<{
    role: string;
    route: '/dashboard' | '/admin' | '/inspector';
    user: AuthUserProfile;
    token: string;
  }>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function readStoredUser(): AuthUserProfile | null {
  try {
    const raw = localStorage.getItem('user_profile') || localStorage.getItem('rail_bd_citizen');
    return raw ? (JSON.parse(raw) as AuthUserProfile) : null;
  } catch {
    return null;
  }
}

function readStoredRole(): string | null {
  try {
    return localStorage.getItem('active_role') || localStorage.getItem('rail_bd_demo_role') || null;
  } catch {
    return null;
  }
}

function readStoredToken(): string | null {
  try {
    return localStorage.getItem('auth_token');
  } catch {
    return null;
  }
}

function buildFallbackDemoToken(role: string): string {
  const payload = btoa(
    JSON.stringify({
      sub: role === 'PASSENGER' ? 'user_citizen_01' : `staff_${role.toLowerCase()}`,
      role,
      demo: true,
      iat: Date.now(),
    })
  );
  return `demo-signed.${payload}.local`;
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUserProfile | null>(() => readStoredUser());
  const [token, setToken] = useState<string | null>(() => readStoredToken());
  const [activeRole, setActiveRole] = useState<string | null>(() => readStoredRole());
  const isDemoMode = import.meta.env.VITE_DEMO_MODE !== 'false';

  const syncFromStorage = useCallback(() => {
    setUser(readStoredUser());
    setToken(readStoredToken());
    setActiveRole(readStoredRole());
  }, []);

  useEffect(() => {
    window.addEventListener('storage', syncFromStorage);
    window.addEventListener('rail-bd-auth-changed', syncFromStorage);
    return () => {
      window.removeEventListener('storage', syncFromStorage);
      window.removeEventListener('rail-bd-auth-changed', syncFromStorage);
    };
  }, [syncFromStorage]);

  const loginWithDemoRole = useCallback(async (roleInput: string) => {
    const meta = ALL_DEMO_ROLES.find((r) => r.role === roleInput) || ALL_DEMO_ROLES[0];
    const role = meta.role;
    const route = getDashboardRouteForRole(role);

    let resolvedUser: AuthUserProfile = {
      id: role === 'PASSENGER' ? 'user_citizen_01' : `staff_${meta.username}`,
      username: meta.username,
      fullNameEn: meta.nameEn,
      fullNameBn: meta.nameBn,
      idLast4: '7482',
      mobile: '01712345678',
      role,
      isIdentityVerified: 1,
    };
    let resolvedToken = buildFallbackDemoToken(role);

    try {
      const apiBase = getApiBaseUrl(import.meta.env.VITE_API_URL);
      const res = await fetch(`${apiBase}/auth/demo-login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.user) {
          resolvedUser = {
            ...resolvedUser,
            ...data.user,
            role: data.role || role,
          };
        }
        if (typeof data?.token === 'string' && data.token.length > 0) {
          resolvedToken = data.token;
        }
      }
    } catch {
      // Graceful offline/local signed demo token fallback
    }

    localStorage.setItem('auth_token', resolvedToken);
    localStorage.setItem('user_profile', JSON.stringify(resolvedUser));
    localStorage.setItem('rail_bd_citizen', JSON.stringify(resolvedUser));
    localStorage.setItem('active_role', role);
    localStorage.setItem('rail_bd_demo_role', role);

    setToken(resolvedToken);
    setUser(resolvedUser);
    setActiveRole(role);
    window.dispatchEvent(new Event('rail-bd-auth-changed'));

    return { role, route, user: resolvedUser, token: resolvedToken };
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('auth_token');
    localStorage.removeItem('user_profile');
    localStorage.removeItem('rail_bd_citizen');
    localStorage.removeItem('active_role');
    localStorage.removeItem('rail_bd_demo_role');
    setToken(null);
    setUser(null);
    setActiveRole(null);
    window.dispatchEvent(new Event('rail-bd-auth-changed'));
  }, []);

  return (
    <AuthContext.Provider value={{ user, token, activeRole, isDemoMode, loginWithDemoRole, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
