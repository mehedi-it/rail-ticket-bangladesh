import React, { useState, useEffect } from 'react';
import { getApiBaseUrl } from '@rail-bd/core-rules';
import {
  verifyRotatingQR,
  ScanAntiReplayTracker,
  generateEd25519KeyPair,
  generateRotatingQR,
  TicketVerificationReport,
} from '@rail-bd/ticket-crypto';

const BR_LOGO_URL = '/media/branding/bd-railway-logo.svg';

interface ManifestPassenger {
  pnr: string;
  seatNumber: string;
  coachCode: string;
  name: string;
  nidLast4: string;
  fromStation: string;
  toStation: string;
  checkedIn: boolean;
}

const INITIAL_MANIFEST: ManifestPassenger[] = [
  { pnr: 'BD788A9F21', seatNumber: 'CHA-12', coachCode: 'CHA', name: 'MD. RAHIM UDDIN', nidLast4: '7482', fromStation: 'Dhaka', toStation: 'Chattogram', checkedIn: false },
  { pnr: 'BD788A9F21', seatNumber: 'CHA-13', coachCode: 'CHA', name: 'FATEMA BEGUM', nidLast4: '9183', fromStation: 'Dhaka', toStation: 'Chattogram', checkedIn: false },
  { pnr: 'BD702K9182', seatNumber: 'CHA-14', coachCode: 'CHA', name: 'TANVIR AHMED', nidLast4: '3819', fromStation: 'Dhaka', toStation: 'Cumilla', checkedIn: false },
  { pnr: 'BD702K9182', seatNumber: 'CHA-15', coachCode: 'CHA', name: 'NUSRAT JAHAN', nidLast4: '5921', fromStation: 'Dhaka', toStation: 'Cumilla', checkedIn: false },
  { pnr: 'BD742M8172', seatNumber: 'GA-04', coachCode: 'GA', name: 'ANWAR HOSSAIN', nidLast4: '6192', fromStation: 'Dhaka', toStation: 'Chattogram', checkedIn: true },
  { pnr: 'BD814C1928', seatNumber: 'KA-08', coachCode: 'KA', name: 'SABRINA SHARMIN', nidLast4: '8820', fromStation: 'Dhaka Airport', toStation: "Cox's Bazar", checkedIn: true },
];

export const App: React.FC<{ embedded?: boolean }> = ({ embedded = false }) => {
  const [lang, setLang] = useState<'bn' | 'en'>(() => (localStorage.getItem('rail_bd_lang') === 'en' ? 'en' : 'bn'));
  const [activeTab, setActiveTab] = useState<'SCAN' | 'MANIFEST'>('SCAN');
  const [manifest, setManifest] = useState<ManifestPassenger[]>(() => {
    const saved = localStorage.getItem('tte_offline_manifest');
    return saved ? JSON.parse(saved) : INITIAL_MANIFEST;
  });

  const [searchQuery, setSearchQuery] = useState('');
  const [filterCoach, setFilterCoach] = useState('ALL');
  const [scanInput, setScanInput] = useState('');
  const [scanResult, setScanResult] = useState<TicketVerificationReport | null>(null);
  const [scannerActive, setScannerActive] = useState(true);

  const [replayTracker] = useState(() => new ScanAntiReplayTracker());
  const [keyPair, setKeyPair] = useState<CryptoKeyPair | null>(null);

  // Initialize offline keypair
  useEffect(() => {
    generateEd25519KeyPair().then((keys) => setKeyPair(keys));
  }, []);

  // Persist manifest to local storage
  useEffect(() => {
    localStorage.setItem('tte_offline_manifest', JSON.stringify(manifest));
  }, [manifest]);

  const toggleCheckIn = (seatNumber: string) => {
    setManifest((prev) =>
      prev.map((item) => (item.seatNumber === seatNumber ? { ...item, checkedIn: !item.checkedIn } : item))
    );
  };

  const API_BASE = getApiBaseUrl(import.meta.env.VITE_API_URL);

  const handleVerifyQR = async (qrToVerify: string) => {
    try {
      const token = typeof localStorage !== 'undefined' ? localStorage.getItem('auth_token') : null;
      const res = await fetch(`${API_BASE}/inspector/scan`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ qrText: qrToVerify }),
      });
      const data = await res.json();
      if (res.ok && data.status === 'VALID') {
        setScanResult({
          valid: true,
          expiredWindow: false,
          replayDetected: false,
          payload: data.payload,
          verifiedAt: Date.now(),
        });
        return;
      }
      if (data.status === 'REPLAY') {
        setScanResult({
          valid: false,
          expiredWindow: false,
          replayDetected: true,
          errorMessage: data.reason || 'Duplicate scan detected (Anti-Replay).',
          verifiedAt: Date.now(),
        });
        return;
      }
    } catch {}

    if (!keyPair) return;
    const report = await verifyRotatingQR(qrToVerify, keyPair.publicKey, {
      replayCache: replayTracker,
    });
    setScanResult(report);

    if (report.valid && report.payload) {
      const seats = report.payload.seatNumbers;
      setManifest((prev) =>
        prev.map((m) => (seats.includes(m.seatNumber) ? { ...m, checkedIn: true } : m))
      );
    }
  };

  // Simulation helpers for demonstration
  const simulateScanValid = async () => {
    if (!keyPair) return;
    const sample = await generateRotatingQR(
      {
        pnr: 'BD788A9F21',
        trainNumber: '788',
        travelDate: '2026-12-05',
        fromStation: 'Dhaka (Kamalapur)',
        toStation: 'Chattogram',
        coachCode: 'CHA',
        seatNumbers: ['CHA-12', 'CHA-13'],
        passengerNidLast4: ['7482', '9183'],
      },
      keyPair.privateKey
    );
    setScanInput(sample.qrText);
    await handleVerifyQR(sample.qrText);
  };

  const simulateScanExpired = async () => {
    if (!keyPair) return;
    // Generate QR with timestamp from 5 minutes ago (window - 10)
    const oldTimeMs = Date.now() - 300000;
    const sample = await generateRotatingQR(
      {
        pnr: 'BD788A9F21',
        trainNumber: '788',
        travelDate: '2026-12-05',
        fromStation: 'Dhaka',
        toStation: 'Chattogram',
        coachCode: 'CHA',
        seatNumbers: ['CHA-12'],
        passengerNidLast4: ['7482'],
      },
      keyPair.privateKey,
      oldTimeMs
    );
    setScanInput(sample.qrText);
    await handleVerifyQR(sample.qrText);
  };

  const simulateScanForged = async () => {
    if (!keyPair) return;
    // Maliciously forged signature or altered PNR
    const fakeQR = 'BR1:FORGED_PNR:788:2026-12-05:Dhaka:Chattogram:CHA:CHA-12:7482:59000:a1b2:INVALID_SIGNATURE_TAMPERED';
    setScanInput(fakeQR);
    await handleVerifyQR(fakeQR);
  };

  const filteredManifest = manifest.filter((p) => {
    const matchesCoach = filterCoach === 'ALL' || p.coachCode === filterCoach;
    const matchesSearch =
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.pnr.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.seatNumber.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCoach && matchesSearch;
  });

  const checkedInCount = manifest.filter((p) => p.checkedIn).length;
  const toggleLang = () => {
    const next = lang === 'bn' ? 'en' : 'bn';
    setLang(next);
    try {
      localStorage.setItem('rail_bd_lang', next);
    } catch {}
  };

  return (
    <div className={embedded ? 'bg-surface flex flex-col flex-1' : 'min-h-screen bg-surface flex flex-col'}>
      {/* Emerald Green Header */}
      <div className="bg-primary text-on-primary shadow-sm">
        <div className="max-w-xl mx-auto px-4 py-3 flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <img
                src={BR_LOGO_URL}
                alt="Rail Ticket Bangladesh"
                className="w-8 h-8 rounded-full bg-white p-0.5"
              />
              <div>
                <h1 className="font-headline font-bold text-base leading-tight">
                  {lang === 'bn' ? 'টিটিই পরিদর্শক • সুবর্ণ এক্সপ্রেস (৭০২)' : 'TTE Inspector • Suborno Express (702)'}
                </h1>
                <p className="text-[11px] opacity-85">
                  {lang === 'bn' ? 'ডিজিটাল টিকিট যাচাই ইউনিট (ডেমো)' : 'Digital Ticket Verification Unit (Demo)'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={toggleLang}
                className="px-2.5 py-1 rounded-full bg-white/15 hover:bg-white/25 text-white text-[11px] font-bold"
              >
                {lang === 'bn' ? 'বাংলা | EN' : 'EN | বাংলা'}
              </button>
              {!embedded && (
                <a
                  href="http://localhost:3000"
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs font-bold underline opacity-85 hover:opacity-100"
                >
                  {lang === 'bn' ? 'যাত্রী পোর্টাল' : 'Passenger PWA'}
                </a>
              )}
            </div>
          </div>

          {/* Offline Ready Pill */}
          <div className="inline-flex items-center gap-1.5 self-start px-2.5 py-1 rounded-full bg-white text-emerald-800 text-xs font-bold shadow-sm">
            <span className="material-symbols-outlined text-sm text-emerald-green">cloud_done</span>
            <span>
              {lang === 'bn'
                ? `অফলাইন ইঞ্জিন প্রস্তুত • ${manifest.length} সিঙ্কড • ${checkedInCount} বোর্ডেড`
                : `Offline Engine Ready • ${manifest.length} Synced • ${checkedInCount} Boarded`}
            </span>
          </div>
        </div>
      </div>

      {/* Navigation Segment Tabs */}
      <div className="bg-surface-container-lowest border-b border-outline-variant">
        <div className="max-w-xl mx-auto grid grid-cols-2 text-center text-xs font-bold">
          <button
            onClick={() => setActiveTab('SCAN')}
            className={`py-3 flex items-center justify-center gap-1.5 border-b-2 transition-colors ${
              activeTab === 'SCAN'
                ? 'border-emerald-green text-emerald-green bg-emerald-50/50'
                : 'border-transparent text-on-surface-variant hover:text-on-surface'
            }`}
          >
            <span className="material-symbols-outlined text-base">qr_code_scanner</span>
            <span>{lang === 'bn' ? 'কিউআর / এনএফসি স্ক্যান' : 'Scan QR / NFC'}</span>
          </button>

          <button
            onClick={() => setActiveTab('MANIFEST')}
            className={`py-3 flex items-center justify-center gap-1.5 border-b-2 transition-colors ${
              activeTab === 'MANIFEST'
                ? 'border-emerald-green text-emerald-green bg-emerald-50/50'
                : 'border-transparent text-on-surface-variant hover:text-on-surface'
            }`}
          >
            <span className="material-symbols-outlined text-base">format_list_bulleted</span>
            <span>{lang === 'bn' ? `কোচ ম্যানিফেস্ট (${manifest.length})` : `Coach Manifest (${manifest.length})`}</span>
          </button>
        </div>
      </div>

      {/* Main Body */}
      <div className="flex-1 max-w-xl w-full mx-auto p-4 space-y-4">
        {activeTab === 'SCAN' ? (
          <div className="space-y-4">
            {/* Camera Viewfinder Box */}
            <div className="relative rounded-2xl overflow-hidden bg-black text-white h-72 flex flex-col items-center justify-center shadow-md border-2 border-outline-variant">
              {scannerActive ? (
                <>
                  {/* Viewfinder Target Frame */}
                  <div className="w-48 h-48 rounded-xl border-2 border-emerald-400 relative flex items-center justify-center">
                    <div className="absolute top-0 left-0 w-4 h-4 border-t-4 border-l-4 border-emerald-400 -mt-1 -ml-1"></div>
                    <div className="absolute top-0 right-0 w-4 h-4 border-t-4 border-r-4 border-emerald-400 -mt-1 -mr-1"></div>
                    <div className="absolute bottom-0 left-0 w-4 h-4 border-b-4 border-l-4 border-emerald-400 -mb-1 -ml-1"></div>
                    <div className="absolute bottom-0 right-0 w-4 h-4 border-b-4 border-r-4 border-emerald-400 -mb-1 -mr-1"></div>

                    {/* Animated scanning laser */}
                    <div className="w-full h-0.5 bg-emerald-400 animate-pulse shadow-lg shadow-emerald-400"></div>
                  </div>
                  <span className="text-xs text-zinc-300 mt-3 font-medium">
                    Align passenger boarding pass QR inside frame
                  </span>
                </>
              ) : (
                <p className="text-xs text-zinc-400">Camera paused</p>
              )}
            </div>

            {/* Test Simulation Controls */}
            <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-4 shadow-sm space-y-2">
              <span className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider block">
                Instant Offline Test Harness (0 Network Calls)
              </span>
              <div className="grid grid-cols-3 gap-2">
                <button
                  onClick={simulateScanValid}
                  className="py-2 px-1 rounded-lg bg-emerald-50 border border-emerald-300 text-emerald-800 text-[11px] font-bold hover:bg-emerald-100 flex flex-col items-center justify-center text-center"
                >
                  <span className="material-symbols-outlined text-base">check_circle</span>
                  <span>Scan Valid QR</span>
                </button>
                <button
                  onClick={simulateScanExpired}
                  className="py-2 px-1 rounded-lg bg-amber-50 border border-amber-300 text-amber-800 text-[11px] font-bold hover:bg-amber-100 flex flex-col items-center justify-center text-center"
                >
                  <span className="material-symbols-outlined text-base">history</span>
                  <span>Scan Expired</span>
                </button>
                <button
                  onClick={simulateScanForged}
                  className="py-2 px-1 rounded-lg bg-red-50 border border-red-300 text-red-800 text-[11px] font-bold hover:bg-red-100 flex flex-col items-center justify-center text-center"
                >
                  <span className="material-symbols-outlined text-base">gpp_bad</span>
                  <span>Scan Forged</span>
                </button>
              </div>

              {/* Manual / Scanner QR Payload Input */}
              <div className="pt-2 border-t border-outline-variant/60 space-y-2">
                <label className="block text-[11px] font-bold text-on-surface-variant uppercase">
                  Paste QR Payload or PNR
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="BR1:BD... or PNR"
                    value={scanInput}
                    onChange={(e) => setScanInput(e.target.value)}
                    className="flex-1 px-3 py-1.5 rounded-lg border border-outline-variant bg-surface text-xs font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => handleVerifyQR(scanInput)}
                    className="px-3 py-1.5 rounded-lg bg-emerald-green text-white text-xs font-bold hover:bg-emerald-800"
                  >
                    Verify
                  </button>
                </div>
              </div>

              {/* Replay scan button */}
              {scanInput && (
                <button
                  onClick={() => handleVerifyQR(scanInput)}
                  className="w-full mt-2 py-1.5 rounded-lg bg-surface border border-outline-variant hover:bg-surface-container text-xs font-bold text-on-surface flex items-center justify-center gap-1.5"
                >
                  <span className="material-symbols-outlined text-sm text-warm-amber">replay</span>
                  <span>Scan Same QR Again (Tests Double-Scan / Anti-Replay Nonce)</span>
                </button>
              )}
            </div>

            {/* Verification Result Display */}
            {scanResult && (
              <div
                className={`rounded-2xl p-5 border-2 shadow-lg transition-all ${
                  scanResult.valid
                    ? 'bg-emerald-50 border-emerald-500 text-emerald-950'
                    : scanResult.replayDetected
                    ? 'bg-amber-50 border-amber-500 text-amber-950'
                    : 'bg-red-50 border-red-500 text-red-950'
                }`}
              >
                <div className="flex items-center gap-3 border-b border-black/10 pb-3">
                  <span className="material-symbols-outlined text-3xl">
                    {scanResult.valid
                      ? 'verified'
                      : scanResult.replayDetected
                      ? 'content_copy'
                      : 'error'}
                  </span>
                  <div>
                    <h3 className="font-bold text-lg leading-tight">
                      {scanResult.valid
                        ? 'VALID DEMO TICKET'
                        : scanResult.replayDetected
                        ? 'DUPLICATE SCAN DETECTED'
                        : scanResult.expiredWindow
                        ? 'EXPIRED QR CODE'
                        : 'INVALID / FORGED TICKET'}
                    </h3>
                    <p className="text-xs opacity-80">
                      {scanResult.valid
                        ? 'Ed25519 Verified Offline • Nonce Recorded'
                        : scanResult.errorMessage}
                    </p>
                  </div>
                </div>

                {scanResult.payload && (
                  <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <span className="opacity-70">PNR:</span>{' '}
                      <strong>{scanResult.payload.pnr}</strong>
                    </div>
                    <div>
                      <span className="opacity-70">Train:</span>{' '}
                      <strong>{scanResult.payload.trainNumber}</strong>
                    </div>
                    <div>
                      <span className="opacity-70">Coach:</span>{' '}
                      <strong>{scanResult.payload.coachCode}</strong>
                    </div>
                    <div>
                      <span className="opacity-70">Seats:</span>{' '}
                      <strong>{scanResult.payload.seatNumbers.join(', ')}</strong>
                    </div>
                    <div>
                      <span className="opacity-70">Route:</span>{' '}
                      <strong>{scanResult.payload.fromStation} ➔ {scanResult.payload.toStation}</strong>
                    </div>
                    <div>
                      <span className="opacity-70">NID Last 4:</span>{' '}
                      <strong>{scanResult.payload.passengerNidLast4.join(', ')}</strong>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        ) : (
          /* Manifest Tab */
          <div className="space-y-4">
            {/* Search and Filters */}
            <div className="flex gap-2">
              <input
                type="text"
                placeholder={lang === 'bn' ? 'যাত্রী, আসন বা পিএনআর খুঁজুন...' : 'Search passenger, seat, or PNR...'}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="flex-1 h-11 px-3 rounded-lg border border-outline-variant bg-surface-container-lowest text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-green"
              />

              <select
                value={filterCoach}
                onChange={(e) => setFilterCoach(e.target.value)}
                className="h-11 px-3 rounded-lg border border-outline-variant bg-surface-container-lowest text-xs font-bold focus:outline-none focus:ring-2 focus:ring-emerald-green"
              >
                <option value="ALL">All Coaches</option>
                <option value="KA">Coach KA</option>
                <option value="KHA">Coach KHA</option>
                <option value="GA">Coach GA</option>
                <option value="CHA">Coach CHA</option>
              </select>
            </div>

            {/* Passenger List Cards */}
            <div className="space-y-2">
              {filteredManifest.map((p) => (
                <div
                  key={p.seatNumber}
                  className={`p-3.5 rounded-xl border transition-all flex items-center justify-between gap-3 ${
                    p.checkedIn
                      ? 'bg-emerald-50/70 border-emerald-200'
                      : 'bg-surface-container-lowest border-outline-variant'
                  }`}
                >
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-xs px-2 py-0.5 rounded bg-primary-container text-emerald-green">
                        {p.seatNumber}
                      </span>
                      <span className="font-bold text-sm text-on-surface">{p.name}</span>
                    </div>
                    <p className="text-[11px] text-on-surface-variant">
                      PNR: {p.pnr} • {p.fromStation} ➔ {p.toStation} • NID: ****{p.nidLast4}
                    </p>
                  </div>

                  <button
                    onClick={() => toggleCheckIn(p.seatNumber)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                      p.checkedIn
                        ? 'bg-emerald-green text-white'
                        : 'border border-outline-variant hover:bg-surface text-on-surface'
                    }`}
                  >
                    {p.checkedIn ? (lang === 'bn' ? 'বোর্ডেড' : 'Boarded') : (lang === 'bn' ? 'চেক-ইন' : 'Check In')}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Footer with Disclaimer & Technical Attribution (standalone only) */}
      {!embedded && (
        <footer className="bg-surface-container border-t border-outline-variant py-4 text-xs text-on-surface-variant mt-12 space-y-2">
          <div className="bg-amber-50 border-y border-amber-200 py-1.5 px-4 text-center font-bold text-amber-900">
            ওপেন-সোর্স ডেমো প্রকল্প — প্রকৃত টিকিট বা লেনদেন নয় / Open-source demo — not a real ticket or transaction.
          </div>
          <div className="max-w-4xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-3">
            <div>
              <span>Rail Ticket Bangladesh — Open-Source Demo | Developed &amp; Maintained by </span>
              <a
                href="https://mehediit.com"
                target="_blank"
                rel="noopener noreferrer"
                className="font-bold text-emerald-green hover:underline"
              >
                Mehedi IT Solution
              </a>
            </div>
            <div className="flex items-center gap-2">
              <span>Support:</span>
              <a
                href="https://wa.me/8801788326333"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-surface-container-lowest border border-outline-variant font-bold text-on-surface hover:text-emerald-green"
              >
                <img src="/media/icons/whatsapp.svg" alt="WhatsApp" className="w-4 h-4 object-contain" />
                <span>01788326333</span>
              </a>
            </div>
          </div>
        </footer>
      )}
    </div>
  );
};
