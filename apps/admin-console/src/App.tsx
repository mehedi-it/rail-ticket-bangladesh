import React, { useState, useEffect } from 'react';
import { ALL_TRAINS, DEMO_STAFF_USERS } from '@rail-bd/db-schema';
import { DESIGN_TOKENS, getApiBaseUrl } from '@rail-bd/core-rules';
import { MediaLibraryModal, MediaAsset } from './components/MediaLibraryModal';
import { DataTable, ConfirmDialog } from './components/AdminUi';

const API_BASE = getApiBaseUrl(import.meta.env.VITE_API_URL);
const BR_LOGO_URL = '/media/branding/bd-railway-logo.svg';
const WHATSAPP_ICON_URL = '/media/icons/whatsapp.svg';

const ROLE_TOURS: Record<string, { titleBn: string; titleEn: string; descBn: string; descEn: string; defaultTab: AdminTab }> = {
  SUPER_ADMIN: {
    titleBn: 'সুপার অ্যাডমিন ট্যুর',
    titleEn: 'Super Admin Tour',
    descBn: 'আপনার সম্পূর্ণ সিস্টেম, লোড ম্যানেজমেন্ট, স্টাফ ও ডেমো ডাটা রিসেট করার অধিকার রয়েছে।',
    descEn: 'You have full access to all modules, Load Management, Staff Roster, and Reset Demo Data.',
    defaultTab: 'TRAFFIC',
  },
  SYSTEM_ADMIN: {
    titleBn: 'সিস্টেম অ্যাডমিন ট্যুর',
    titleEn: 'System Admin Tour',
    descBn: 'আপনি ট্রাফিক কন্ট্রোল (লোড ম্যানেজমেন্ট) এবং মিডিয়া লাইব্রেরি পরিচালনা করতে পারেন।',
    descEn: 'You manage Traffic Control (Load Management), Media Library, and Fleet settings.',
    defaultTab: 'TRAFFIC',
  },
  ZONE_ADMIN: {
    titleBn: 'জোন অ্যাডমিন ট্যুর',
    titleEn: 'Zone Admin Tour',
    descBn: 'পূর্বাঞ্চল/পশ্চিমাঞ্চল ট্রেন অপারেশন এবং স্টাফ রোস্টার পর্যবেক্ষণ করুন।',
    descEn: 'Monitor Eastern/Western zone train operations and staff roster.',
    defaultTab: 'STAFF',
  },
  STATION_ADMIN: {
    titleBn: 'স্টেশন অ্যাডমিন ট্যুর',
    titleEn: 'Station Admin Tour',
    descBn: 'স্টেশন কাউন্টার ও রোল পারমিশন ম্যাট্রিক্স পরিচালনা করুন।',
    descEn: 'Manage station counters and review role permission matrix.',
    defaultTab: 'COUNTER',
  },
  TICKET_COUNTER: {
    titleBn: 'টিকিট কাউন্টার (POS) ট্যুর',
    titleEn: 'Ticket Counter POS Tour',
    descBn: 'কাউন্টার থেকে সরাসরি যাত্রীদের টিকিট ইস্যু ও থার্মাল রিসিট প্রিন্ট করুন।',
    descEn: 'Issue instant station counter tickets and preview 80mm thermal receipts.',
    defaultTab: 'COUNTER',
  },
  TICKET_CHECKER: {
    titleBn: 'টিটিই পরিদর্শক ট্যুর',
    titleEn: 'Ticket Checker (TTE) Tour',
    descBn: 'ইন্সপেক্টর অ্যাপে গিয়ে যাত্রীদের ডিজিটাল কিউআর কোড স্ক্যান ও যাচাই করুন।',
    descEn: 'Use the TTE Inspector portal to scan and verify passenger QR tickets offline or online.',
    defaultTab: 'MATRIX',
  },
  FINANCE_AUDITOR: {
    titleBn: 'ফাইন্যান্স অডিটর ট্যুর',
    titleEn: 'Finance Auditor Tour',
    descBn: 'সমস্ত অটো-রিফান্ড, বাতিলকরণ এবং অডিট লগ রিয়েল-টাইমে পর্যালোচনা করুন।',
    descEn: 'Inspect live refund ledger, cancellation deductions, and audit logs.',
    defaultTab: 'REFUNDS',
  },
  PASSENGER: {
    titleBn: 'যাত্রী পোর্টাল ট্যুর',
    titleEn: 'Passenger Demo Tour',
    descBn: 'পাবলিক টিকিটিং ওয়েব পোর্টালে গিয়ে ট্রেন সার্চ, আসন নির্বাচন ও ডেমো পেমেন্ট করুন।',
    descEn: 'Visit the Passenger Web Portal to search trains, select seats, and pay via demo simulator.',
    defaultTab: 'COUNTER',
  },
};

type AdminTab = 'COUNTER' | 'MEDIA' | 'STAFF' | 'MATRIX' | 'TRAFFIC' | 'REFUNDS';

const ADMIN_CONSOLE_ROLES = ['SUPER_ADMIN', 'SYSTEM_ADMIN', 'ZONE_ADMIN', 'STATION_ADMIN', 'TICKET_COUNTER', 'FINANCE_AUDITOR'];

const ALLOWED_TABS_BY_ROLE: Record<string, AdminTab[]> = {
  SUPER_ADMIN: ['COUNTER', 'MEDIA', 'STAFF', 'MATRIX', 'REFUNDS', 'TRAFFIC'],
  SYSTEM_ADMIN: ['MEDIA', 'TRAFFIC', 'REFUNDS', 'MATRIX'],
  ZONE_ADMIN: ['STAFF', 'MATRIX', 'REFUNDS'],
  STATION_ADMIN: ['COUNTER', 'STAFF', 'MATRIX'],
  TICKET_COUNTER: ['COUNTER'],
  FINANCE_AUDITOR: ['REFUNDS', 'MATRIX'],
};

function readInitialAdminRole(): string {
  try {
    const stored = localStorage.getItem('active_role') || localStorage.getItem('rail_bd_demo_role');
    if (stored && ADMIN_CONSOLE_ROLES.includes(stored)) return stored;
  } catch {}
  return 'SUPER_ADMIN';
}

function getDefaultTabForRole(role: string): AdminTab {
  const allowed = ALLOWED_TABS_BY_ROLE[role] || ['COUNTER'];
  const preferred = ROLE_TOURS[role]?.defaultTab;
  return preferred && allowed.includes(preferred) ? preferred : allowed[0];
}

export const App: React.FC<{ embedded?: boolean }> = ({ embedded = false }) => {
  const [lang, setLang] = useState<'bn' | 'en'>(() => (localStorage.getItem('rail_bd_lang') === 'en' ? 'en' : 'bn'));
  const [currentRole, setCurrentRole] = useState<string>(() => readInitialAdminRole());
  const [activeTab, setActiveTab] = useState<AdminTab>(() => getDefaultTabForRole(readInitialAdminRole()));
  const [tourDismissed, setTourDismissed] = useState<boolean>(false);
  const [resetConfirmOpen, setResetConfirmOpen] = useState<boolean>(false);
  const [dataLoading, setDataLoading] = useState<boolean>(false);
  const [dataError, setDataError] = useState<string>('');
  const [staffList, setStaffList] = useState<any[]>(DEMO_STAFF_USERS);

  // Live API Data
  const [trafficState, setTrafficState] = useState({
    manualThrottleMode: 'NORMAL' as 'NORMAL' | 'MODERATE' | 'STRICT',
    admissionRatePerSec: 1200,
    activeHolds: 0,
    conflictRatePercent: 0,
    gatewayLatencyMs: 42,
  });
  const [refundsList, setRefundsList] = useState<any[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [statusMessage, setStatusMessage] = useState('');

  // Station Counter form
  const [selectedTrain, setSelectedTrain] = useState('suborno-express-701-702');
  const [selectedCoach, setSelectedCoach] = useState('GA');
  const [counterPassengerName, setCounterPassengerName] = useState('MD. ASHRAFUL ISLAM');
  const [counterNid, setCounterNid] = useState('4829104829');
  const [counterSeats, setCounterSeats] = useState<string[]>(['GA-08']);
  const [lastIssuedPnr, setLastIssuedPnr] = useState<string | null>(null);

  // Media Library state
  const [isMediaModalOpen, setIsMediaModalOpen] = useState(false);
  const [mediaTargetField, setMediaTargetField] = useState<string>('hero');
  const [heroBannerUrl, setHeroBannerUrl] = useState('/media/trains/hero-train-landscape.svg');
  const [trainPhotoUrl, setTrainPhotoUrl] = useState('/media/trains/sonar-bangla-express.svg');

  const allowedTabs = ALLOWED_TABS_BY_ROLE[currentRole] || ['COUNTER'];
  const isTrafficAllowed = allowedTabs.includes('TRAFFIC');

  const getAuthHeaders = (extra?: Record<string, string>) => {
    const token = typeof localStorage !== 'undefined' ? localStorage.getItem('auth_token') : null;
    return {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(extra || {}),
    };
  };

  const loadBackendData = async () => {
    setDataLoading(true);
    setDataError('');
    try {
      const headers = getAuthHeaders();
      if (allowedTabs.includes('REFUNDS')) {
        const [refRes, audRes] = await Promise.all([
          fetch(`${API_BASE}/admin/refunds`, { headers }),
          fetch(`${API_BASE}/admin/audit-logs`, { headers }),
        ]);
        if (refRes.ok) {
          const refJson = await refRes.json();
          setRefundsList(refJson.refunds || []);
        }
        if (audRes.ok) {
          const audJson = await audRes.json();
          setAuditLogs(audJson.logs || []);
        }
      }

      if (allowedTabs.includes('STAFF')) {
        const stRes = await fetch(`${API_BASE}/admin/staff`, { headers });
        if (stRes.ok) {
          const stJson = await stRes.json();
          if (Array.isArray(stJson) && stJson.length > 0) setStaffList(stJson);
        }
      }

      if (isTrafficAllowed) {
        const trRes = await fetch(`${API_BASE}/admin/traffic`, { headers });
        if (trRes.ok) {
          setTrafficState(await trRes.json());
        }
      }
    } catch {
      setDataError(lang === 'bn' ? 'অ্যাডমিন ডাটা লোড করা যায়নি।' : 'Failed to load admin data.');
    } finally {
      setDataLoading(false);
    }
  };

  useEffect(() => {
    const syncRole = () => {
      const next = readInitialAdminRole();
      setCurrentRole(next);
      setActiveTab(getDefaultTabForRole(next));
    };
    window.addEventListener('storage', syncRole);
    window.addEventListener('rail-bd-auth-changed', syncRole);
    return () => {
      window.removeEventListener('storage', syncRole);
      window.removeEventListener('rail-bd-auth-changed', syncRole);
    };
  }, []);

  useEffect(() => {
    loadBackendData();
    const onFocus = () => {
      if (document.visibilityState === 'visible') loadBackendData();
    };
    window.addEventListener('focus', loadBackendData);
    document.addEventListener('visibilitychange', onFocus);
    return () => {
      window.removeEventListener('focus', loadBackendData);
      document.removeEventListener('visibilitychange', onFocus);
    };
  }, [currentRole, activeTab]);

  const handleRoleSwitch = async (newRole: string) => {
    if (!ADMIN_CONSOLE_ROLES.includes(newRole)) return;
    try {
      const res = await fetch(`${API_BASE}/auth/demo-login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: newRole }),
      });
      if (!res.ok) return;
      const data = await res.json();
      if (data?.token) {
        localStorage.setItem('auth_token', data.token);
      }
      if (data?.user) {
        localStorage.setItem('user_profile', JSON.stringify(data.user));
        localStorage.setItem('rail_bd_citizen', JSON.stringify(data.user));
      }
      localStorage.setItem('active_role', newRole);
      localStorage.setItem('rail_bd_demo_role', newRole);
      setCurrentRole(newRole);
      setTourDismissed(false);
      setActiveTab(getDefaultTabForRole(newRole));
      window.dispatchEvent(new Event('rail-bd-auth-changed'));
    } catch {}
  };

  const handleResetDemo = async () => {
    if (currentRole !== 'SUPER_ADMIN') return;
    setResetConfirmOpen(false);
    const res = await fetch(`${API_BASE}/admin/reset-demo`, {
      method: 'POST',
      headers: getAuthHeaders(),
    });
    if (res.ok) {
      setStatusMessage(lang === 'bn' ? 'ডেমো ডাটাবেস সফলভাবে রিসেট করা হয়েছে!' : 'Demo data reset successfully!');
      await loadBackendData();
      setTimeout(() => setStatusMessage(''), 3000);
    }
  };

  const handleUpdateThrottle = async (mode: 'NORMAL' | 'MODERATE' | 'STRICT', rate: number) => {
    const res = await fetch(`${API_BASE}/admin/traffic/throttle`, {
      method: 'POST',
      headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ manualThrottleMode: mode, admissionRatePerSec: rate }),
    });
    if (res.ok) {
      setStatusMessage(lang === 'bn' ? `লোড ম্যানেজমেন্ট মোড: ${mode}` : `Load Management mode updated to ${mode}`);
      await loadBackendData();
      setTimeout(() => setStatusMessage(''), 2500);
    }
  };

  const handleIssueCounterTicket = () => {
    if (!counterPassengerName || !counterNid) return;
    const newPnr = `BD${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
    setLastIssuedPnr(newPnr);
    setStatusMessage(lang === 'bn' ? `কাউন্টার টিকিট ইস্যু হয়েছে: ${newPnr}` : `Counter Ticket Issued: ${newPnr}`);
  };

  const tour = ROLE_TOURS[currentRole] || ROLE_TOURS.SUPER_ADMIN;

  return (
    <div className={embedded ? 'bg-slate-50 flex flex-col flex-1 text-gray-900' : 'min-h-screen bg-slate-50 flex flex-col text-gray-900'}>
      {/* Header (full header in standalone, compact workspace bar when embedded in web-pwa) */}
      {embedded ? (
        <div className="bg-white border-b border-gray-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="font-bold text-lg text-[#006A4E]">
                {lang === 'bn' ? 'রেলওয়ে অপারেশনস ও কন্ট্রোল সেন্টার' : 'Railway Operations & Control Center'}
              </h1>
              <p className="text-xs font-semibold text-gray-500">
                {lang === 'bn' ? 'ওপেন-সোর্স ডেমো' : 'Open-Source Demo'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={loadBackendData}
                disabled={dataLoading}
                className="px-3 py-1.5 rounded-lg border border-[#006A4E]/30 bg-white hover:bg-[#ECFDF5] text-[#006A4E] text-xs font-bold disabled:opacity-50"
              >
                {lang === 'bn' ? 'রিফ্রেশ' : 'Refresh'}
              </button>
              <label className="text-xs font-bold text-gray-600">
                {lang === 'bn' ? 'ডেমো রোল:' : 'Demo Role:'}
              </label>
              <select
                aria-label="Select Demo Role"
                value={currentRole}
                onChange={(e) => handleRoleSwitch(e.target.value)}
                className="px-3 py-1.5 rounded-lg bg-[#ECFDF5] border border-[#006A4E]/30 text-xs font-bold text-[#006A4E]"
              >
                {ADMIN_CONSOLE_ROLES.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
              {currentRole === 'SUPER_ADMIN' && (
                <button
                  type="button"
                  onClick={() => setResetConfirmOpen(true)}
                  className="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold"
                >
                  {lang === 'bn' ? 'ডেমো ডাটা রিসেট' : 'Reset Demo Data'}
                </button>
              )}
            </div>
          </div>
        </div>
      ) : (
        <header className="sticky top-0 z-30 bg-white border-b border-gray-200 shadow-sm">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <img src={BR_LOGO_URL} alt="Rail Ticket Bangladesh" className="w-10 h-10 object-contain" />
              <div>
                <h1 className="font-bold text-lg text-[#006A4E]">
                  {lang === 'bn' ? 'রেলওয়ে অপারেশনস ও কন্ট্রোল সেন্টার' : 'Railway Operations & Control Center'}
                </h1>
                <p className="text-xs font-semibold text-gray-500">
                  {lang === 'bn' ? 'ওপেন-সোর্স ডেমো' : 'Open-Source Demo'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const next = lang === 'bn' ? 'en' : 'bn';
                  setLang(next);
                  localStorage.setItem('rail_bd_lang', next);
                }}
                className="px-3 py-1.5 rounded-full border border-[#006A4E]/30 text-[#006A4E] text-xs font-bold bg-white hover:bg-[#ECFDF5]"
              >
                {lang === 'bn' ? 'বাংলা | EN' : 'EN | বাংলা'}
              </button>

              <button
                type="button"
                onClick={loadBackendData}
                disabled={dataLoading}
                className="px-3 py-1.5 rounded-lg border border-[#006A4E]/30 bg-white hover:bg-[#ECFDF5] text-[#006A4E] text-xs font-bold disabled:opacity-50"
              >
                {lang === 'bn' ? 'রিফ্রেশ' : 'Refresh'}
              </button>
              <label className="text-xs font-bold text-gray-600">
                {lang === 'bn' ? 'ডেমো রোল:' : 'Demo Role:'}
              </label>
              <select
                aria-label="Select Demo Role"
                value={currentRole}
                onChange={(e) => handleRoleSwitch(e.target.value)}
                className="px-3 py-1.5 rounded-lg bg-[#ECFDF5] border border-[#006A4E]/30 text-xs font-bold text-[#006A4E]"
              >
                {ADMIN_CONSOLE_ROLES.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>

              {currentRole === 'SUPER_ADMIN' && (
                <button
                  type="button"
                  onClick={() => setResetConfirmOpen(true)}
                  className="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold"
                >
                  {lang === 'bn' ? 'ডেমো ডাটা রিসেট' : 'Reset Demo Data'}
                </button>
              )}
            </div>
          </div>
        </header>
      )}

      <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-6 space-y-6 flex-1">
        {/* Dismissible Guided Tour Banner */}
        {!tourDismissed && (
          <div className="bg-[#ECFDF5] border border-[#006A4E]/30 rounded-xl p-4 flex items-center justify-between gap-4">
            <div>
              <h2 className="font-bold text-[#006A4E] text-base">
                {lang === 'bn' ? tour.titleBn : tour.titleEn} ({currentRole})
              </h2>
              <p className="text-sm text-gray-700 mt-0.5">{lang === 'bn' ? tour.descBn : tour.descEn}</p>
            </div>
            <button
              type="button"
              onClick={() => setTourDismissed(true)}
              className="px-3 py-1.5 bg-white border border-[#006A4E]/30 rounded-lg text-xs font-bold text-[#006A4E] shrink-0"
            >
              {lang === 'bn' ? 'বন্ধ করুন' : 'Dismiss'}
            </button>
          </div>
        )}

        {statusMessage && (
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-900 px-4 py-2.5 rounded-lg text-sm font-bold">
            {statusMessage}
          </div>
        )}

        {/* Navigation Tabs (Role-Gated) */}
        <div className="flex flex-wrap gap-2 border-b border-gray-200 pb-3">
          {(
            [
              { id: 'COUNTER', labelBn: 'কাউন্টার POS', labelEn: 'Station Counter POS' },
              { id: 'MEDIA', labelBn: 'মিডিয়া লাইব্রেরি', labelEn: 'Media Library' },
              { id: 'STAFF', labelBn: 'স্টাফ রোস্টার', labelEn: 'Staff Roster' },
              { id: 'MATRIX', labelBn: 'অনুমতি ম্যাট্রিক্স', labelEn: 'Permissions Matrix' },
              { id: 'REFUNDS', labelBn: 'ফাইন্যান্স ও রিফান্ড অডিট', labelEn: 'Finance & Refund Audit' },
              { id: 'TRAFFIC', labelBn: 'ট্রাফিক কন্ট্রোল (লোড ম্যানেজমেন্ট)', labelEn: 'Traffic Control (Load Management)' },
            ] as Array<{ id: AdminTab; labelBn: string; labelEn: string }>
          )
            .filter((tb) => allowedTabs.includes(tb.id))
            .map((tb) => (
            <button
              key={tb.id}
              type="button"
              onClick={() => setActiveTab(tb.id)}
              className={`px-4 py-2 rounded-lg text-sm font-bold transition-colors ${
                activeTab === tb.id ? 'bg-[#006A4E] text-white' : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50'
              }`}
            >
              {lang === 'bn' ? tb.labelBn : tb.labelEn}
            </button>
          ))}
        </div>

        {/* Tab 1: Counter POS */}
        {activeTab === 'COUNTER' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 bg-white border border-gray-200 rounded-xl p-6 shadow-sm space-y-4">
              <h2 className="text-lg font-bold text-[#006A4E]">
                {lang === 'bn' ? 'স্টেশন কাউন্টার টিকিট ইস্যু (POS)' : 'Station Counter POS Ticketing'}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-600 mb-1">{lang === 'bn' ? 'ট্রেন' : 'Train'}</label>
                  <select
                    value={selectedTrain}
                    onChange={(e) => setSelectedTrain(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                  >
                    {ALL_TRAINS.slice(0, 15).map((t) => (
                      <option key={t.id} value={t.id}>
                        {lang === 'bn' ? t.nameBn : t.nameEn} ({t.number})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-600 mb-1">{lang === 'bn' ? 'কোচ' : 'Coach'}</label>
                  <select
                    value={selectedCoach}
                    onChange={(e) => setSelectedCoach(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                  >
                    <option value="KA">KA (AC_B)</option>
                    <option value="GA">GA (S_CHAIR)</option>
                    <option value="CHA">CHA (SNIGDHA)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-600 mb-1">{lang === 'bn' ? 'যাত্রীর নাম' : 'Passenger Name'}</label>
                  <input
                    type="text"
                    value={counterPassengerName}
                    onChange={(e) => setCounterPassengerName(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-600 mb-1">{lang === 'bn' ? 'এনআইডি (১০/১৭ সংখ্যা)' : 'NID (10/17 Digits)'}</label>
                  <input
                    type="text"
                    value={counterNid}
                    onChange={(e) => setCounterNid(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                  />
                </div>
              </div>
              <button
                type="button"
                onClick={handleIssueCounterTicket}
                className="px-6 py-2.5 bg-[#006A4E] text-white font-bold rounded-lg text-sm hover:bg-[#00523C]"
              >
                {lang === 'bn' ? 'কাউন্টার টিকিট ইস্যু করুন' : 'Issue Counter Ticket'}
              </button>
            </div>

            <div className="lg:col-span-5 bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
              <h3 className="text-sm font-bold text-gray-500 uppercase mb-3">
                {lang === 'bn' ? '৮০মিমি থার্মাল পিওএস রিসিট প্রিভিউ' : '80mm Thermal POS Receipt Preview'}
              </h3>
              <div className="font-mono text-xs bg-slate-50 border border-dashed border-gray-400 p-4 rounded-lg space-y-1">
                <div className="text-center font-bold">RAIL TICKET BANGLADESH (DEMO)</div>
                <div className="text-center">--------------------------------</div>
                <div>PNR    : {lastIssuedPnr || 'BD-POS-DEMO'}</div>
                <div>TRAIN  : {selectedTrain}</div>
                <div>COACH  : {selectedCoach} ({counterSeats.join(', ')})</div>
                <div>NAME   : {counterPassengerName}</div>
                <div>NID    : ****{counterNid.slice(-4)}</div>
                <div className="text-center">--------------------------------</div>
                <div className="text-center">OPEN-SOURCE DEMO RECEIPT</div>
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Media Library */}
        {activeTab === 'MEDIA' && (
          <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm space-y-4">
            <h2 className="text-lg font-bold text-[#006A4E]">
              {lang === 'bn' ? 'মিডিয়া লাইব্রেরি ম্যানেজার' : 'Media Library Manager'}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="border border-gray-200 rounded-xl p-4 space-y-3">
                <div className="font-bold text-sm">{lang === 'bn' ? 'হিরো ব্যানার অ্যাসেট' : 'Hero Banner Asset'}</div>
                <img src={heroBannerUrl} alt="Hero Preview" className="h-36 w-full object-cover rounded-lg border" />
                <button
                  type="button"
                  onClick={() => {
                    setMediaTargetField('hero');
                    setIsMediaModalOpen(true);
                  }}
                  className="px-4 py-2 bg-[#006A4E] text-white text-xs font-bold rounded-lg"
                >
                  {lang === 'bn' ? 'মিডিয়া লাইব্রেরি খুলুন' : 'Open Media Library'}
                </button>
              </div>
              <div className="border border-gray-200 rounded-xl p-4 space-y-3">
                <div className="font-bold text-sm">{lang === 'bn' ? 'ফিচার্ড ট্রেন ছবি' : 'Featured Train Photo'}</div>
                <img src={trainPhotoUrl} alt="Train Preview" className="h-36 w-full object-cover rounded-lg border" />
                <button
                  type="button"
                  onClick={() => {
                    setMediaTargetField('train');
                    setIsMediaModalOpen(true);
                  }}
                  className="px-4 py-2 bg-[#006A4E] text-white text-xs font-bold rounded-lg"
                >
                  {lang === 'bn' ? 'মিডিয়া লাইব্রেরি খুলুন' : 'Open Media Library'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Tab 3: Staff Roster */}
        {activeTab === 'STAFF' && (
          <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm space-y-4">
            <h2 className="text-lg font-bold text-[#006A4E]">
              {lang === 'bn' ? 'স্টাফ রোস্টার ও রোল তালিকা' : 'Staff Roster & Role Directory'}
            </h2>
            <DataTable
              lang={lang}
              rows={staffList}
              rowKey={(s) => s.id}
              searchableText={(s) => `${s.role} ${s.username} ${s.fullName} ${s.assignedZone}`}
              searchPlaceholderBn="নাম, ইউজারনেম বা রোল খুঁজুন..."
              searchPlaceholderEn="Search staff name, username, or role..."
              filterOptions={[
                { value: 'EAST', label: 'EAST' },
                { value: 'WEST', label: 'WEST' },
                { value: 'ALL', label: 'ALL' },
              ]}
              filterMatch={(s, val) => s.assignedZone === val}
              loading={dataLoading}
              error={dataError}
              exportFilename="rail-bd-staff-roster.csv"
              columns={[
                { key: 'role', labelBn: 'রোল', labelEn: 'Role', sortValue: (s) => s.role, csvValue: (s) => s.role, render: (s) => <span className="font-bold text-[#006A4E]">{s.role}</span> },
                { key: 'username', labelBn: 'ইউজারনেম', labelEn: 'Username', sortValue: (s) => s.username, csvValue: (s) => s.username, render: (s) => <span className="font-mono">{s.username}</span> },
                { key: 'fullName', labelBn: 'পূর্ণ নাম', labelEn: 'Full Name', sortValue: (s) => s.fullName, csvValue: (s) => s.fullName, render: (s) => s.fullName },
                { key: 'zone', labelBn: 'জোন', labelEn: 'Zone', sortValue: (s) => s.assignedZone, csvValue: (s) => s.assignedZone, render: (s) => s.assignedZone },
              ]}
            />
          </div>
        )}

        {/* Tab 4: Permissions Matrix */}
        {activeTab === 'MATRIX' && (
          <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm space-y-3">
            <h2 className="text-lg font-bold text-[#006A4E]">
              {lang === 'bn' ? '৮-রোল আরবিএসি অনুমতি ম্যাট্রিক্স' : '8-Role RBAC Permissions Matrix'}
            </h2>
            <p className="text-sm text-gray-600">
              {lang === 'bn'
                ? `সক্রিয় রোল: ${currentRole}। ট্রাফিক কন্ট্রোল (লোড ম্যানেজমেন্ট) শুধুমাত্র SUPER_ADMIN এবং SYSTEM_ADMIN-এর জন্য সীমাবদ্ধ।`
                : `Active Role: ${currentRole}. Traffic Control (Load Management) is restricted to SUPER_ADMIN & SYSTEM_ADMIN.`}
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
              {ADMIN_CONSOLE_ROLES.map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => handleRoleSwitch(r)}
                  className={`p-3 rounded-lg border text-left font-bold ${
                    currentRole === r ? 'border-[#006A4E] bg-[#ECFDF5] text-[#006A4E]' : 'border-gray-200 bg-slate-50'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Tab 5: Finance & Refund Audit */}
        {activeTab === 'REFUNDS' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm space-y-3">
              <h2 className="text-lg font-bold text-[#006A4E]">
                {lang === 'bn' ? 'রিফান্ড লেজার (ফাইন্যান্স অডিটর)' : 'Live Refund Ledger (Finance Auditor)'}
              </h2>
              <DataTable
                lang={lang}
                rows={refundsList}
                rowKey={(r, i) => r.id || String(i)}
                searchableText={(r) => `${r.pnr} ${r.reasonEn} ${r.refundTrxId}`}
                searchPlaceholderBn="পিএনআর বা রিফান্ড আইডি খুঁজুন..."
                searchPlaceholderEn="Search PNR or refund Trx ID..."
                loading={dataLoading}
                error={dataError}
                emptyBn="এই সেশনে কোনো রিফান্ড রেকর্ড নেই।"
                emptyEn="No refunds recorded yet in this session."
                exportFilename="rail-bd-refund-ledger.csv"
                pageSize={6}
                columns={[
                  { key: 'pnr', labelBn: 'পিএনআর', labelEn: 'PNR', sortValue: (r) => r.pnr, csvValue: (r) => r.pnr, render: (r) => <strong>{r.pnr}</strong> },
                  { key: 'reason', labelBn: 'বিবরণ', labelEn: 'Reason', csvValue: (r) => r.reasonEn, render: (r) => <span className="text-xs">{lang === 'bn' ? r.reasonBn || r.reasonEn : r.reasonEn}</span> },
                  { key: 'amount', labelBn: 'পরিমাণ', labelEn: 'Amount', sortValue: (r) => r.amount, csvValue: (r) => r.amount, render: (r) => <span className="font-bold text-emerald-700">৳{r.amount}</span> },
                ]}
              />
            </div>

            <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm space-y-3">
              <h2 className="text-lg font-bold text-gray-900">
                {lang === 'bn' ? 'সিস্টেম অডিট লগ' : 'System Audit Logs'}
              </h2>
              <DataTable
                lang={lang}
                rows={auditLogs}
                rowKey={(l, i) => l.id || String(i)}
                searchableText={(l) => `${l.action} ${l.actor} ${l.detail}`}
                searchPlaceholderBn="অ্যাকশন বা রোল খুঁজুন..."
                searchPlaceholderEn="Search action, actor, or detail..."
                loading={dataLoading}
                error={dataError}
                emptyBn="এখনো কোনো অডিট ইভেন্ট রেকর্ড হয়নি।"
                emptyEn="No audit events recorded yet."
                exportFilename="rail-bd-audit-logs.csv"
                pageSize={6}
                columns={[
                  { key: 'action', labelBn: 'অ্যাকশন', labelEn: 'Action', sortValue: (l) => l.action, csvValue: (l) => l.action, render: (l) => <span className="font-bold text-[#006A4E] text-xs">{l.action}</span> },
                  { key: 'actor', labelBn: 'অ্যাক্টর', labelEn: 'Actor', sortValue: (l) => l.actor, csvValue: (l) => l.actor, render: (l) => <span className="text-xs">{l.actor}</span> },
                  { key: 'detail', labelBn: 'বিস্তারিত', labelEn: 'Detail', csvValue: (l) => l.detail, render: (l) => <span className="text-xs">{l.detail}</span> },
                ]}
              />
            </div>
          </div>
        )}

        {/* Tab 6: Role-Gated Traffic Control (Load Management) */}
        {activeTab === 'TRAFFIC' && isTrafficAllowed && (
          <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm space-y-6">
            <div>
              <h2 className="text-lg font-bold text-[#006A4E]">
                {lang === 'bn' ? 'ট্রাফিক কন্ট্রোল ও লোড ম্যানেজমেন্ট' : 'Traffic Control — Load Management'}
              </h2>
              <p className="text-sm text-gray-600">
                {lang === 'bn'
                  ? 'অভ্যন্তরীণ অনুরোধ থ্রটল, আসন লক এবং গেটওয়ে লেটেন্সি নিয়ন্ত্রণ।'
                  : 'Internal request throttle, active seat locks, conflict rate, and gateway latency controls.'}
              </p>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="p-4 bg-slate-50 border rounded-xl">
                <div className="text-xs text-gray-500">{lang === 'bn' ? 'প্রবেশ হার' : 'Admission Rate'}</div>
                <div className="text-2xl font-bold text-[#006A4E]">{trafficState.admissionRatePerSec}/sec</div>
              </div>
              <div className="p-4 bg-slate-50 border rounded-xl">
                <div className="text-xs text-gray-500">{lang === 'bn' ? 'সক্রিয় হোল্ড' : 'Active Holds'}</div>
                <div className="text-2xl font-bold text-gray-900">{trafficState.activeHolds}</div>
              </div>
              <div className="p-4 bg-slate-50 border rounded-xl">
                <div className="text-xs text-gray-500">{lang === 'bn' ? 'সংঘর্ষের হার' : 'Conflict Rate'}</div>
                <div className="text-2xl font-bold text-amber-700">{trafficState.conflictRatePercent}%</div>
              </div>
              <div className="p-4 bg-slate-50 border rounded-xl">
                <div className="text-xs text-gray-500">{lang === 'bn' ? 'গেটওয়ে লেটেন্সি' : 'Gateway Latency'}</div>
                <div className="text-2xl font-bold text-gray-900">{trafficState.gatewayLatencyMs}ms</div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-gray-100">
              <span className="text-sm font-bold text-gray-700">
                {lang === 'bn' ? 'ম্যানুয়াল রিকোয়েস্ট থ্রটল:' : 'Manual Request Throttle:'}
              </span>
              {(['NORMAL', 'MODERATE', 'STRICT'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => handleUpdateThrottle(mode, mode === 'NORMAL' ? 1200 : mode === 'MODERATE' ? 500 : 150)}
                  className={`px-4 py-2 rounded-lg text-xs font-bold ${
                    trafficState.manualThrottleMode === mode
                      ? 'bg-[#006A4E] text-white'
                      : 'bg-slate-100 text-gray-700 hover:bg-slate-200'
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={resetConfirmOpen}
        title={lang === 'bn' ? 'ডেমো ডাটা রিসেট নিশ্চিত করুন' : 'Confirm Demo Data Reset'}
        message={
          lang === 'bn'
            ? 'এটি সমস্ত অস্থায়ী বুকিং, সিট লক এবং রিফান্ড লেজার রিসেট করবে। আপনি কি নিশ্চিত?'
            : 'This will reset all temporary bookings, seat locks, and refund ledger entries. Continue?'
        }
        confirmLabel={lang === 'bn' ? 'হ্যাঁ, রিসেট করুন' : 'Yes, Reset Demo'}
        cancelLabel={lang === 'bn' ? 'বাতিল' : 'Cancel'}
        onConfirm={handleResetDemo}
        onCancel={() => setResetConfirmOpen(false)}
      />

      {/* Footer with Disclaimer & Attribution (standalone only) */}
      {!embedded && (
        <footer className="mt-auto bg-white border-t border-gray-200">
        <div className="bg-amber-50 border-b border-amber-200 py-2 px-4 text-center text-xs font-bold text-amber-900">
          {DESIGN_TOKENS.disclaimer.combined}
        </div>
        <div className="max-w-7xl mx-auto px-4 py-4 flex flex-wrap items-center justify-between gap-4 text-xs text-gray-600">
          <span>Rail Ticket Bangladesh — Open-Source Demo</span>
          <div className="flex items-center gap-4">
            <span>
              Developed &amp; Maintained by{' '}
              <a href={DESIGN_TOKENS.attribution.developerUrl} target="_blank" rel="noopener noreferrer" className="font-bold text-[#006A4E] hover:underline">
                {DESIGN_TOKENS.attribution.developer}
              </a>
            </span>
            <a href={DESIGN_TOKENS.attribution.supportWhatsappUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-bold text-[#006A4E] hover:underline">
              <img src={WHATSAPP_ICON_URL} alt="" className="w-4 h-4" />
              <span>{DESIGN_TOKENS.attribution.supportPhone}</span>
            </a>
          </div>
        </div>
        </footer>
      )}

      <MediaLibraryModal
        isOpen={isMediaModalOpen}
        onClose={() => setIsMediaModalOpen(false)}
        onSelect={(asset: MediaAsset) => {
          if (mediaTargetField === 'hero') setHeroBannerUrl(asset.publicUrl);
          else setTrainPhotoUrl(asset.publicUrl);
        }}
      />
    </div>
  );
};
