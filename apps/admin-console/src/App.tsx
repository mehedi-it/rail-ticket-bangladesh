import React, { useState, useEffect } from 'react';
import { ALL_TRAINS, DEMO_STAFF_USERS } from '@rail-bd/db-schema';
import { DESIGN_TOKENS, getApiBaseUrl } from '@rail-bd/core-rules';
import { MediaLibraryModal, MediaAsset } from './components/MediaLibraryModal';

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

function readInitialAdminRole(): string {
  try {
    const stored = localStorage.getItem('active_role') || localStorage.getItem('rail_bd_demo_role');
    if (stored && ADMIN_CONSOLE_ROLES.includes(stored)) return stored;
  } catch {}
  return 'SUPER_ADMIN';
}

export const App: React.FC<{ embedded?: boolean }> = ({ embedded: _embedded = false }) => {
  const [lang, setLang] = useState<'bn' | 'en'>(() => (localStorage.getItem('rail_bd_lang') === 'en' ? 'en' : 'bn'));
  const [currentRole, setCurrentRole] = useState<string>(() => readInitialAdminRole());
  const [activeTab, setActiveTab] = useState<AdminTab>(() => ROLE_TOURS[readInitialAdminRole()]?.defaultTab || 'COUNTER');
  const [tourDismissed, setTourDismissed] = useState<boolean>(false);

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

  const isTrafficAllowed = ['SUPER_ADMIN', 'SYSTEM_ADMIN'].includes(currentRole);

  const loadBackendData = async () => {
    try {
      const [refRes, audRes] = await Promise.all([
        fetch(`${API_BASE}/admin/refunds`).then((r) => r.json()).catch(() => ({ refunds: [] })),
        fetch(`${API_BASE}/admin/audit-logs`).then((r) => r.json()).catch(() => ({ logs: [] })),
      ]);
      setRefundsList(refRes.refunds || []);
      setAuditLogs(audRes.logs || []);

      if (isTrafficAllowed) {
        const trRes = await fetch(`${API_BASE}/admin/traffic`, {
          headers: { 'X-Staff-Role': currentRole },
        });
        if (trRes.ok) {
          setTrafficState(await trRes.json());
        }
      }
    } catch {}
  };

  useEffect(() => {
    const syncRole = () => {
      const next = readInitialAdminRole();
      setCurrentRole(next);
      const tour = ROLE_TOURS[next];
      if (tour) setActiveTab(tour.defaultTab);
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
  }, [currentRole, activeTab]);

  const handleRoleSwitch = (newRole: string) => {
    setCurrentRole(newRole);
    setTourDismissed(false);
    const tour = ROLE_TOURS[newRole];
    if (tour) setActiveTab(tour.defaultTab);
    try {
      localStorage.setItem('active_role', newRole);
      localStorage.setItem('rail_bd_demo_role', newRole);
      window.dispatchEvent(new Event('rail-bd-auth-changed'));
    } catch {}
  };

  const handleResetDemo = async () => {
    if (currentRole !== 'SUPER_ADMIN') return;
    const res = await fetch(`${API_BASE}/admin/reset-demo`, {
      method: 'POST',
      headers: { 'X-Staff-Role': 'SUPER_ADMIN' },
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
      headers: { 'Content-Type': 'application/json', 'X-Staff-Role': currentRole },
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
    <div className="min-h-screen bg-slate-50 flex flex-col text-gray-900">
      {/* Header with 8-Role One-Click Demo Switcher */}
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

            <label className="text-xs font-bold text-gray-600">
              {lang === 'bn' ? 'ডেমো রোল:' : 'Demo Role:'}
            </label>
            <select
              aria-label="Select Demo Role"
              value={currentRole}
              onChange={(e) => handleRoleSwitch(e.target.value)}
              className="px-3 py-1.5 rounded-lg bg-[#ECFDF5] border border-[#006A4E]/30 text-xs font-bold text-[#006A4E]"
            >
              {Object.keys(ROLE_TOURS).map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>

            {currentRole === 'SUPER_ADMIN' && (
              <button
                type="button"
                onClick={handleResetDemo}
                className="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold"
              >
                {lang === 'bn' ? 'ডেমো ডাটা রিসেট' : 'Reset Demo Data'}
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-6 space-y-6 flex-1">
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

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-gray-200 pb-3">
          {(
            [
              { id: 'COUNTER', labelBn: 'কাউন্টার POS', labelEn: 'Station Counter POS' },
              { id: 'MEDIA', labelBn: 'মিডিয়া লাইব্রেরি', labelEn: 'Media Library' },
              { id: 'STAFF', labelBn: 'স্টাফ রোস্টার (৮ রোল)', labelEn: 'Staff Roster (8 Roles)' },
              { id: 'MATRIX', labelBn: 'অনুমতি ম্যাট্রিক্স', labelEn: 'Permissions Matrix' },
              { id: 'REFUNDS', labelBn: 'ফাইন্যান্স ও রিফান্ড অডিট', labelEn: 'Finance & Refund Audit' },
              ...(isTrafficAllowed ? [{ id: 'TRAFFIC' as AdminTab, labelBn: 'ট্রাফিক কন্ট্রোল (লোড ম্যানেজমেন্ট)', labelEn: 'Traffic Control (Load Management)' }] : []),
            ] as Array<{ id: AdminTab; labelBn: string; labelEn: string }>
          ).map((tb) => (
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
                  <label className="block text-xs font-bold text-gray-600 mb-1">Train</label>
                  <select
                    value={selectedTrain}
                    onChange={(e) => setSelectedTrain(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                  >
                    {ALL_TRAINS.slice(0, 15).map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.nameEn} ({t.number})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-600 mb-1">Coach</label>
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
                  <label className="block text-xs font-bold text-gray-600 mb-1">Passenger Name</label>
                  <input
                    type="text"
                    value={counterPassengerName}
                    onChange={(e) => setCounterPassengerName(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-600 mb-1">NID (10/17 Digits)</label>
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
              <h3 className="text-sm font-bold text-gray-500 uppercase mb-3">80mm Thermal POS Receipt Preview</h3>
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
                <div className="font-bold text-sm">Hero Banner Asset</div>
                <img src={heroBannerUrl} alt="Hero Preview" className="h-36 w-full object-cover rounded-lg border" />
                <button
                  type="button"
                  onClick={() => {
                    setMediaTargetField('hero');
                    setIsMediaModalOpen(true);
                  }}
                  className="px-4 py-2 bg-[#006A4E] text-white text-xs font-bold rounded-lg"
                >
                  Open Media Library
                </button>
              </div>
              <div className="border border-gray-200 rounded-xl p-4 space-y-3">
                <div className="font-bold text-sm">Featured Train Photo</div>
                <img src={trainPhotoUrl} alt="Train Preview" className="h-36 w-full object-cover rounded-lg border" />
                <button
                  type="button"
                  onClick={() => {
                    setMediaTargetField('train');
                    setIsMediaModalOpen(true);
                  }}
                  className="px-4 py-2 bg-[#006A4E] text-white text-xs font-bold rounded-lg"
                >
                  Open Media Library
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Tab 3: Staff Roster */}
        {activeTab === 'STAFF' && (
          <div className="bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-[#006A4E] text-white font-bold">
                  <th className="py-3 px-4">Role</th>
                  <th className="py-3 px-4">Username</th>
                  <th className="py-3 px-4">Full Name</th>
                  <th className="py-3 px-4">Zone</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {DEMO_STAFF_USERS.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50">
                    <td className="py-2.5 px-4 font-bold text-[#006A4E]">{s.role}</td>
                    <td className="py-2.5 px-4 font-mono">{s.username}</td>
                    <td className="py-2.5 px-4">{s.fullName}</td>
                    <td className="py-2.5 px-4">{s.assignedZone}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Tab 4: Permissions Matrix */}
        {activeTab === 'MATRIX' && (
          <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm space-y-3">
            <h2 className="text-lg font-bold text-[#006A4E]">8-Role RBAC Permissions Matrix</h2>
            <p className="text-sm text-gray-600">
              Active Role: <strong>{currentRole}</strong>. Traffic Control (Load Management) is restricted to SUPER_ADMIN &amp; SYSTEM_ADMIN.
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              {Object.keys(ROLE_TOURS).map((r) => (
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
              {refundsList.length === 0 ? (
                <p className="text-sm text-gray-500">No refunds recorded yet in this session.</p>
              ) : (
                <div className="space-y-2">
                  {refundsList.map((r) => (
                    <div key={r.id} className="p-3 bg-slate-50 border rounded-lg flex justify-between text-sm">
                      <div>
                        <strong>PNR {r.pnr}</strong> — {r.reasonEn}
                        <div className="text-xs text-gray-500">{r.refundTrxId}</div>
                      </div>
                      <div className="font-bold text-emerald-700">৳{r.amount}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm space-y-3">
              <h2 className="text-lg font-bold text-gray-900">
                {lang === 'bn' ? 'সিস্টেম অডিট লগ' : 'System Audit Logs'}
              </h2>
              {auditLogs.length === 0 ? (
                <p className="text-sm text-gray-500">No audit events recorded yet.</p>
              ) : (
                <div className="space-y-2 max-h-80 overflow-y-auto">
                  {auditLogs.map((log) => (
                    <div key={log.id} className="p-2.5 bg-slate-50 border rounded text-xs">
                      <span className="font-bold text-[#006A4E]">{log.action}</span> • {log.actor} • {log.detail}
                    </div>
                  ))}
                </div>
              )}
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
                <div className="text-xs text-gray-500">Admission Rate</div>
                <div className="text-2xl font-bold text-[#006A4E]">{trafficState.admissionRatePerSec}/sec</div>
              </div>
              <div className="p-4 bg-slate-50 border rounded-xl">
                <div className="text-xs text-gray-500">Active Holds</div>
                <div className="text-2xl font-bold text-gray-900">{trafficState.activeHolds}</div>
              </div>
              <div className="p-4 bg-slate-50 border rounded-xl">
                <div className="text-xs text-gray-500">Conflict Rate</div>
                <div className="text-2xl font-bold text-amber-700">{trafficState.conflictRatePercent}%</div>
              </div>
              <div className="p-4 bg-slate-50 border rounded-xl">
                <div className="text-xs text-gray-500">Gateway Latency</div>
                <div className="text-2xl font-bold text-gray-900">{trafficState.gatewayLatencyMs}ms</div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-gray-100">
              <span className="text-sm font-bold text-gray-700">Manual Request Throttle:</span>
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
      </main>

      {/* Footer with Disclaimer & Attribution */}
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
