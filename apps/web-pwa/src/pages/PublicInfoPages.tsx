import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useI18n } from '../i18n';
import { apiClient } from '../api';
import { DESIGN_TOKENS, PROHIBITED_ITEMS } from '@rail-bd/core-rules';
import { CheckCircle2, Search, Wallet, Mail, Phone, Bell, HelpCircle, ShieldCheck } from 'lucide-react';

export const VerifyTicketPage: React.FC = () => {
  const { lang, formatBdt, formatNum } = useI18n();
  const [pnr, setPnr] = useState('');
  const [mobile, setMobile] = useState('');
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState('');

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setResult(null);
    try {
      const data = await apiClient.verifyTicketPublic(pnr.trim().toUpperCase(), mobile.trim());
      setResult(data.ticket);
    } catch (err: any) {
      setError(err.message || (lang === 'bn' ? 'টিকিট যাচাই করা যায়নি' : 'Verification failed'));
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-10 space-y-6">
      <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm space-y-4">
        <h1 className="text-2xl font-bold text-[#006A4E]">
          {lang === 'bn' ? 'টিকিট যাচাই ও প্রিন্ট' : 'Verify & Print Ticket'}
        </h1>
        <p className="text-sm text-gray-600">
          {lang === 'bn'
            ? 'আপনার পিএনআর নম্বর এবং মোবাইল নম্বর দিয়ে টিকিটের সত্যতা যাচাই করুন।'
            : 'Enter your PNR code and mobile number to verify an issued demo ticket.'}
        </p>

        <form onSubmit={handleVerify} className="space-y-4">
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-1">
              {lang === 'bn' ? 'পিএনআর নম্বর (PNR)' : 'PNR Code'}
            </label>
            <input
              type="text"
              required
              value={pnr}
              onChange={(e) => setPnr(e.target.value)}
              placeholder="e.g. BD7K2P9Q"
              className="w-full px-3.5 py-2.5 border border-gray-300 rounded-lg text-base uppercase"
            />
          </div>
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-1">
              {lang === 'bn' ? 'মোবাইল নম্বর (ঐচ্ছিক)' : 'Mobile Number (Optional)'}
            </label>
            <input
              type="text"
              value={mobile}
              onChange={(e) => setMobile(e.target.value)}
              placeholder="01712345678"
              className="w-full px-3.5 py-2.5 border border-gray-300 rounded-lg text-base"
            />
          </div>
          <button
            type="submit"
            className="w-full py-3 bg-[#006A4E] hover:bg-[#00523C] text-white font-bold rounded-lg inline-flex items-center justify-center gap-2"
          >
            <Search className="w-4 h-4" aria-hidden="true" />
            <span>{lang === 'bn' ? 'টিকিট যাচাই করুন' : 'Verify Ticket'}</span>
          </button>
        </form>

        {error && (
          <div role="alert" className="p-4 bg-red-50 border border-red-200 rounded-lg text-sm font-semibold text-red-700">
            {error}
          </div>
        )}

        {result && (
          <div className="p-5 bg-[#ECFDF5] border border-[#006A4E]/30 rounded-xl space-y-2 text-sm">
            <div className="flex items-center gap-2 text-[#006A4E] font-bold text-base">
              <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
              <span>{lang === 'bn' ? 'বৈধ টিকিট পাওয়া গেছে' : 'Valid Ticket Found'}</span>
            </div>
            <div>PNR: <strong>{result.pnr}</strong> • Status: <strong>{result.status}</strong></div>
            <div>{lang === 'bn' ? result.trainNameBn : result.trainNameEn} ({formatNum(result.travelDate)})</div>
            <div>{lang === 'bn' ? 'আসন:' : 'Seats:'} {result.coachCode} — {(result.seats || []).join(', ')}</div>
            <div>{lang === 'bn' ? 'মোট ভাড়া:' : 'Total Fare:'} <strong>{formatBdt(result.totalFare)}</strong></div>
            <div className="pt-2 flex gap-3">
              <Link to={`/ticket/${result.pnr}`} className="px-4 py-2 bg-[#006A4E] text-white font-bold rounded-lg text-xs">
                {lang === 'bn' ? 'বোর্ডিং পাস দেখুন' : 'View Boarding Pass'}
              </Link>
              <a
                href={apiClient.getPdfUrl(result.pnr)}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2 bg-white border border-[#006A4E] text-[#006A4E] font-bold rounded-lg text-xs"
              >
                PDF
              </a>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export const RefundPage: React.FC = () => {
  const { lang, formatBdt, formatNum } = useI18n();
  const [wallet, setWallet] = useState<{ balanceBdt: number; refunds: any[] }>({ balanceBdt: 0, refunds: [] });

  useEffect(() => {
    apiClient.getWallet().then(setWallet);
  }, []);

  const tiers = [
    { windowBn: '৪৮ ঘণ্টার বেশি আগে', windowEn: '> 48 hours before departure', ded: '10%' },
    { windowBn: '২৪ থেকে ৪৮ ঘণ্টা আগে', windowEn: '24 – 48 hours before departure', ded: '25%' },
    { windowBn: '১২ থেকে ২৪ ঘণ্টা আগে', windowEn: '12 – 24 hours before departure', ded: '50%' },
    { windowBn: '৬ থেকে ১২ ঘণ্টা আগে', windowEn: '6 – 12 hours before departure', ded: '75%' },
    { windowBn: '৬ ঘণ্টার কম সময় বাকি', windowEn: '< 6 hours before departure', ded: '100% (Non-refundable)' },
  ];

  return (
    <div className="max-w-4xl mx-auto px-4 py-10 space-y-6">
      <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#006A4E]">{lang === 'bn' ? 'রিফান্ড ও বাতিলকরণ নীতি' : 'Refund Policy & Demo Wallet'}</h1>
          <p className="text-sm text-gray-600 mt-1">
            {lang === 'bn' ? 'বাতিলকৃত এবং স্বয়ংক্রিয় রিফান্ডকৃত অর্থের বিবরণ' : 'Cancellation deduction tiers and your Demo Wallet refund ledger'}
          </p>
        </div>
        <div className="bg-[#ECFDF5] border border-[#006A4E]/20 rounded-xl px-5 py-3 flex items-center gap-3">
          <Wallet className="w-6 h-6 text-[#006A4E]" aria-hidden="true" />
          <div>
            <div className="text-xs text-gray-600">{lang === 'bn' ? 'মোট রিফান্ড ব্যালেন্স' : 'Demo Wallet Balance'}</div>
            <div className="text-xl font-bold text-[#006A4E]">{formatBdt(wallet.balanceBdt)}</div>
          </div>
        </div>
      </div>

      <div className="bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-[#006A4E] text-white text-sm font-bold">
              <th className="py-3 px-4">{lang === 'bn' ? 'যাত্রার পূর্বে সময়' : 'Time Before Departure'}</th>
              <th className="py-3 px-4">{lang === 'bn' ? 'কর্তনের হার' : 'Deduction Rate'}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200 text-sm">
            {tiers.map((tr, i) => (
              <tr key={i} className={i % 2 === 0 ? 'bg-white' : 'bg-slate-50'}>
                <td className="py-3 px-4 font-semibold">{lang === 'bn' ? tr.windowBn : tr.windowEn}</td>
                <td className="py-3 px-4 font-bold text-[#006A4E]">{formatNum(tr.ded)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm space-y-3">
        <h2 className="text-lg font-bold text-gray-900">
          {lang === 'bn' ? 'সাম্প্রতিক রিফান্ড লেনদেন' : 'Recent Demo Wallet Refunds'}
        </h2>
        {wallet.refunds.length === 0 ? (
          <p className="text-sm text-gray-500">
            {lang === 'bn' ? 'এখনও কোনো রিফান্ড লেনদেন নেই।' : 'No refund transactions recorded yet.'}
          </p>
        ) : (
          <div className="space-y-2">
            {wallet.refunds.map((r) => (
              <div key={r.id} className="p-3 bg-slate-50 border border-gray-200 rounded-lg flex flex-wrap justify-between text-sm">
                <div>
                  <strong>PNR {r.pnr}</strong> — {lang === 'bn' ? r.reasonBn : r.reasonEn}
                  <div className="text-xs text-gray-500">TrxID: {r.refundTrxId}</div>
                </div>
                <div className="font-bold text-emerald-700">+{formatBdt(r.amount)}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export const NoticesPage: React.FC = () => {
  const { lang } = useI18n();
  const notices = [
    {
      date: '2026-12-01',
      titleBn: '১০ দিন অগ্রিম টিকিট বুকিং নিয়মাবলী',
      titleEn: '10-Day Advance Ticket Booking Window',
      bodyBn: 'যাত্রার তারিখসহ সর্বোচ্চ ১০ দিন আগে পর্যন্ত অনলাইনে টিকিট ক্রয় করা যাবে।',
      bodyEn: 'Passengers can purchase tickets online up to 10 days prior to the journey date.',
    },
    {
      date: '2026-11-28',
      titleBn: 'আসন প্রতি ৪টি টিকিট কোটা',
      titleEn: 'Maximum 4 Seats Per Citizen Account',
      bodyBn: 'একটি যাচাইকৃত অ্যাকাউন্ট থেকে একসাথে সর্বোচ্চ ৪টি আসন ক্রয় করা যাবে।',
      bodyEn: 'A maximum of 4 seats may be booked per verified citizen account in one transaction.',
    },
  ];
  return (
    <div className="max-w-3xl mx-auto px-4 py-10 space-y-4">
      <h1 className="text-2xl font-bold text-[#006A4E] flex items-center gap-2">
        <Bell className="w-6 h-6" aria-hidden="true" />
        <span>{lang === 'bn' ? 'জরুরি বিজ্ঞপ্তি' : 'Operational Notices'}</span>
      </h1>
      {notices.map((n, i) => (
        <div key={i} className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm space-y-1">
          <div className="text-xs font-bold text-amber-700">{n.date}</div>
          <h2 className="text-lg font-bold text-gray-900">{lang === 'bn' ? n.titleBn : n.titleEn}</h2>
          <p className="text-sm text-gray-600">{lang === 'bn' ? n.bodyBn : n.bodyEn}</p>
        </div>
      ))}
    </div>
  );
};

export const HelpPage: React.FC = () => {
  const { lang } = useI18n();
  return (
    <div className="max-w-3xl mx-auto px-4 py-10 space-y-6">
      <h1 className="text-2xl font-bold text-[#006A4E] flex items-center gap-2">
        <HelpCircle className="w-6 h-6" aria-hidden="true" />
        <span>{lang === 'bn' ? 'সহায়তা ও সাধারণ জিজ্ঞাসা (FAQ)' : 'Help, Baggage Rules & FAQ'}</span>
      </h1>

      <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm space-y-3">
        <h2 className="text-lg font-bold text-gray-900">
          {lang === 'bn' ? 'বিনামূল্যে লাগেজ বহনের সীমা' : 'Free Baggage Allowance'}
        </h2>
        <ul className="list-disc pl-5 text-sm text-gray-700 space-y-1">
          <li>AC_B / AC_S / SNIGDHA: 56 kg</li>
          <li>First Class (F_BERTH / F_SEAT / F_CHAIR): 37.5 kg</li>
          <li>Shovon Chair / Shovon: 28 kg</li>
          <li>Shulov / Commuter: 23 kg</li>
        </ul>
      </div>

      <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm space-y-3">
        <h2 className="text-lg font-bold text-gray-900">
          {lang === 'bn' ? 'নিষিদ্ধ সামগ্রী' : 'Prohibited Items'}
        </h2>
        <ul className="list-disc pl-5 text-sm text-gray-700 space-y-1">
          {PROHIBITED_ITEMS.map((item, i) => (
            <li key={i}>{item}</li>
          ))}
        </ul>
      </div>
    </div>
  );
};

export const ContactPage: React.FC = () => {
  const { lang } = useI18n();
  return (
    <div className="max-w-2xl mx-auto px-4 py-10 space-y-6">
      <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm space-y-4">
        <h1 className="text-2xl font-bold text-[#006A4E]">
          {lang === 'bn' ? 'যোগাযোগ ও কারিগরি সহায়তা' : 'Contact & Technical Support'}
        </h1>
        <div className="space-y-3 text-base text-gray-700">
          <p className="flex items-center gap-2">
            <Phone className="w-5 h-5 text-[#006A4E]" aria-hidden="true" />
            <span>{lang === 'bn' ? 'ডেমো হেল্পলাইন: ০১৭৮৮-৩২৬৩৩৩ (ডেমো)' : 'Demo Helpline: 01788326333 (Demo)'}</span>
          </p>
          <p className="flex items-center gap-2">
            <img src="/media/icons/whatsapp.svg" alt="" className="w-5 h-5" />
            <span>{lang === 'bn' ? 'হোয়াটসঅ্যাপ / সাপোর্ট:' : 'WhatsApp / Support:'}</span>
            <a href={DESIGN_TOKENS.attribution.supportWhatsappUrl} target="_blank" rel="noopener noreferrer" className="font-bold text-[#006A4E] hover:underline">
              {DESIGN_TOKENS.attribution.supportPhone}
            </a>
          </p>
          <p className="text-sm text-gray-600 pt-2 border-t border-gray-100">
            {lang === 'bn' ? 'ডেভেলপমেন্ট ও রক্ষণাবেক্ষণে ' : 'Developed & Maintained by '}
            <a href={DESIGN_TOKENS.attribution.developerUrl} target="_blank" rel="noopener noreferrer" className="font-bold text-[#006A4E] hover:underline">
              {DESIGN_TOKENS.attribution.developer}
            </a>
          </p>
        </div>
      </div>
    </div>
  );
};

export const DemoInboxPage: React.FC = () => {
  const { lang } = useI18n();
  const [messages, setMessages] = useState<any[]>([]);

  useEffect(() => {
    apiClient.getDemoInbox().then((d) => setMessages(d.messages || []));
  }, []);

  return (
    <div className="max-w-3xl mx-auto px-4 py-10 space-y-5">
      <h1 className="text-2xl font-bold text-[#006A4E] flex items-center gap-2">
        <Mail className="w-6 h-6" aria-hidden="true" />
        <span>{lang === 'bn' ? 'ডেমো এসএমএস ও ইমেইল ইনবক্স' : 'Demo SMS & Email Inbox'}</span>
      </h1>
      {messages.length === 0 ? (
        <div className="bg-white border border-gray-200 rounded-xl p-8 text-center text-gray-500">
          {lang === 'bn'
            ? 'এখনও কোনো বার্তা নেই। টিকিট ক্রয় বা বাতিল করলে এখানে ডেমো এসএমএস/ইমেইল দেখা যাবে।'
            : 'No messages yet. Complete or cancel a demo booking to see simulated SMS & Email notifications here.'}
        </div>
      ) : (
        <div className="space-y-3">
          {messages.map((m) => (
            <div key={m.id} className="bg-white border border-gray-200 rounded-xl p-4 shadow-sm space-y-1">
              <div className="flex justify-between text-xs font-bold text-[#006A4E]">
                <span>{m.channel} • {m.recipient}</span>
                <span>{new Date(m.createdAt).toLocaleTimeString()}</span>
              </div>
              <div className="font-bold text-gray-900">{lang === 'bn' ? m.subjectBn : m.subjectEn}</div>
              <p className="text-sm text-gray-600">{lang === 'bn' ? m.bodyBn : m.bodyEn}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export const LoginPage: React.FC = () => {
  const { lang } = useI18n();
  const navigate = useNavigate();
  const [loggedInRole, setLoggedInRole] = useState<string>('');

  const demoRoles = [
    { role: 'PASSENGER', nameBn: 'যাত্রী (মোঃ তরিকুল ইসলাম)', nameEn: 'Passenger (Md. Tariqul Islam)', username: 'citizen_01', route: '/dashboard' },
    { role: 'SUPER_ADMIN', nameBn: 'সুপার অ্যাডমিন', nameEn: 'Super Admin', username: 'superadmin', route: '/dashboard' },
    { role: 'SYSTEM_ADMIN', nameBn: 'সিস্টেম অ্যাডমিন', nameEn: 'System Admin', username: 'sysadmin', route: '/dashboard' },
    { role: 'ZONE_ADMIN', nameBn: 'জোন অ্যাডমিন', nameEn: 'Zone Admin', username: 'zoneadmin_east', route: '/dashboard' },
    { role: 'STATION_ADMIN', nameBn: 'স্টেশন অ্যাডমিন', nameEn: 'Station Admin', username: 'station_dhaka', route: '/dashboard' },
    { role: 'TICKET_COUNTER', nameBn: 'টিকিট কাউন্টার (POS)', nameEn: 'Ticket Counter (POS)', username: 'counter_kamalapur_01', route: '/dashboard' },
    { role: 'TICKET_CHECKER', nameBn: 'টিটিই পরিদর্শক', nameEn: 'TTE Ticket Checker', username: 'tte_suborno_01', route: '/dashboard' },
    { role: 'FINANCE_AUDITOR', nameBn: 'ফাইন্যান্স অডিটর', nameEn: 'Finance Auditor', username: 'auditor_hq', route: '/dashboard' },
  ];

  const handleOneClickRole = (item: (typeof demoRoles)[number]) => {
    localStorage.setItem(
      'rail_bd_citizen',
      JSON.stringify({
        id: item.role === 'PASSENGER' ? 'user_citizen_01' : `staff_${item.username}`,
        fullNameEn: item.nameEn,
        fullNameBn: item.nameBn,
        idLast4: '7482',
        mobile: '01712345678',
        role: item.role,
        isIdentityVerified: 1,
      })
    );
    localStorage.setItem('rail_bd_demo_role', item.role);
    setLoggedInRole(item.role);
    navigate(item.route);
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-12">
      <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm space-y-5">
        <div className="text-center space-y-1">
          <ShieldCheck className="w-10 h-10 text-[#006A4E] mx-auto" aria-hidden="true" />
          <h1 className="text-2xl font-bold text-gray-900">
            {lang === 'bn' ? 'এক-ক্লিক ডেমো লগইন (সকল রোল)' : 'One-Click Demo Login (All 8 Roles)'}
          </h1>
          <p className="text-sm text-gray-600">
            {lang === 'bn'
              ? 'কোনো ওটিপি বা পাসওয়ার্ড ছাড়াই যেকোনো রোলে এক ক্লিকে প্রবেশ করুন।'
              : 'Click any role below to sign in immediately (no OTP or password required in demo mode).'}
          </p>
        </div>

        {loggedInRole && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-sm font-bold text-emerald-800 text-center">
            {lang === 'bn' ? `লগইন সফল: ${loggedInRole}` : `Signed in as ${loggedInRole}`}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {demoRoles.map((item) => (
            <button
              key={item.role}
              type="button"
              onClick={() => handleOneClickRole(item)}
              className="p-3.5 text-left border border-gray-200 hover:border-[#006A4E] hover:bg-[#ECFDF5] rounded-xl transition-colors flex flex-col gap-1"
            >
              <span className="text-xs font-bold text-[#006A4E]">{item.role}</span>
              <span className="text-sm font-bold text-gray-900">
                {lang === 'bn' ? item.nameBn : item.nameEn}
              </span>
            </button>
          ))}
        </div>

        <div className="text-center text-sm text-gray-600 pt-2 border-t border-gray-100">
          {lang === 'bn' ? 'নতুন নাগরিক?' : 'New citizen?'}{' '}
          <Link to="/register" className="text-[#006A4E] font-bold hover:underline">
            {lang === 'bn' ? 'এনআইডি নিবন্ধন করুন' : 'Register with NID/BRN'}
          </Link>
        </div>
      </div>
    </div>
  );
};
