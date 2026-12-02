import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useI18n } from '../i18n';

export const RegisterPage: React.FC = () => {
  const { lang } = useI18n();
  const navigate = useNavigate();

  const [step, setStep] = useState<1 | 2>(1);
  const [mobile, setMobile] = useState('01712345678');
  const [otp, setOtp] = useState('123456');
  const [idType, setIdType] = useState<'NID' | 'BRN'>('NID');
  const [idNumber, setIdNumber] = useState('5918274821');
  const [dob, setDob] = useState('1988-06-15');
  const [fullNameEn, setFullNameEn] = useState('Kazi Nazrul Islam');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSendOtp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!mobile || mobile.length < 11) {
      setErrorMsg('Please enter a valid 11-digit mobile number');
      return;
    }
    setErrorMsg(null);
    setStep(2);
  };

  const handleVerifyKyc = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setLoading(true);

    try {
      const res = await fetch('http://127.0.0.1:8787/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mobile,
          otp,
          idType,
          idNumber,
          dob,
          fullNameEn,
        }),
      });

      const data = await res.json();
      setLoading(false);

      if (!res.ok) {
        setErrorMsg(data.error || 'Identity verification failed');
        return;
      }

      // Store verified citizen profile in localStorage
      localStorage.setItem('rail_bd_user', JSON.stringify(data.user));
      alert(lang === 'bn' ? 'জাতীয় পরিচয়পত্র যাচাইকরণ সফল হয়েছে!' : 'One-time citizen NID verification successful!');
      navigate('/');
    } catch {
      setLoading(false);
      setErrorMsg('Unable to connect to verification server. Please verify Edge API is running.');
    }
  };

  return (
    <div className="max-w-md mx-auto my-8 bg-surface-container-lowest border border-outline-variant rounded-xl p-8 shadow-sm space-y-6">
      <div className="text-center space-y-2">
        <div className="w-14 h-14 mx-auto rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-green">
          <span className="material-symbols-outlined text-3xl">verified_user</span>
        </div>
        <h1 className="font-headline text-2xl font-bold text-on-surface">
          {lang === 'bn' ? 'নাগরিক নিবন্ধন ও এনআইডি যাচাই' : 'Citizen Registration & KYC'}
        </h1>
        <p className="text-xs text-on-surface-variant">
          {lang === 'bn'
            ? 'বাংলাদেশ রেলওয়ে নীতিমালা: একবার অ্যাকাউন্টেই এনআইডি/জন্ম নিবন্ধন যাচাই'
            : 'One-time account verification with Election Commission Porichoy KYC'}
        </p>
      </div>

      {errorMsg && (
        <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-lg flex items-center gap-2">
          <span className="material-symbols-outlined text-sm shrink-0">error</span>
          <span>{errorMsg}</span>
        </div>
      )}

      {step === 1 ? (
        <form onSubmit={handleSendOtp} className="space-y-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-bold uppercase tracking-wider text-on-surface">
              {lang === 'bn' ? 'মোবাইল নম্বর' : 'Mobile Number'}
            </label>
            <input
              type="tel"
              value={mobile}
              onChange={(e) => setMobile(e.target.value)}
              placeholder="017XXXXXXXX"
              className="w-full h-11 px-3 rounded-lg border border-outline-variant bg-surface text-on-surface font-semibold text-sm focus:outline-none focus:ring-2 focus:ring-emerald-green"
              required
            />
          </div>

          <button
            type="submit"
            className="w-full h-11 rounded-lg bg-emerald-green text-white font-bold text-sm hover:bg-emerald-800 transition-colors"
          >
            {lang === 'bn' ? 'ওটিপি কোড পাঠান' : 'Send Verification OTP'}
          </button>
        </form>
      ) : (
        <form onSubmit={handleVerifyKyc} className="space-y-4">
          {/* OTP Code */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold uppercase tracking-wider text-on-surface">
              {lang === 'bn' ? 'এসএমএস ওটিপি কোড (টেস্টিং কোড: 123456)' : 'SMS OTP Code (Dev: 123456)'}
            </label>
            <input
              type="text"
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              className="w-full h-11 px-3 rounded-lg border border-outline-variant bg-surface text-on-surface font-bold text-sm tracking-widest text-center focus:outline-none focus:ring-2 focus:ring-emerald-green"
              required
            />
          </div>

          {/* Full Name */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold uppercase tracking-wider text-on-surface">
              {lang === 'bn' ? 'সম্পূর্ণ নাম (এনআইডি অনুযায়ী)' : 'Full Name (as in NID)'}
            </label>
            <input
              type="text"
              value={fullNameEn}
              onChange={(e) => setFullNameEn(e.target.value)}
              className="w-full h-11 px-3 rounded-lg border border-outline-variant bg-surface text-on-surface font-semibold text-sm focus:outline-none focus:ring-2 focus:ring-emerald-green"
              required
            />
          </div>

          {/* ID Type Selection */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold uppercase tracking-wider text-on-surface">
              {lang === 'bn' ? 'পরিচয়পত্রের ধরন' : 'Identification Document'}
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setIdType('NID')}
                className={`h-11 rounded-lg border font-bold text-xs flex items-center justify-center gap-1.5 transition-colors ${
                  idType === 'NID'
                    ? 'border-emerald-green bg-emerald-50 text-emerald-green'
                    : 'border-outline-variant bg-surface text-on-surface-variant'
                }`}
              >
                <span className="material-symbols-outlined text-sm">badge</span>
                <span>National ID (NID)</span>
              </button>

              <button
                type="button"
                onClick={() => setIdType('BRN')}
                className={`h-11 rounded-lg border font-bold text-xs flex items-center justify-center gap-1.5 transition-colors ${
                  idType === 'BRN'
                    ? 'border-emerald-green bg-emerald-50 text-emerald-green'
                    : 'border-outline-variant bg-surface text-on-surface-variant'
                }`}
              >
                <span className="material-symbols-outlined text-sm">cake</span>
                <span>Birth Cert (BRN)</span>
              </button>
            </div>
          </div>

          {/* ID Number */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold uppercase tracking-wider text-on-surface">
              {idType === 'NID'
                ? lang === 'bn'
                  ? 'এনআইডি নম্বর (১০ বা ১৭ ডিজিট)'
                  : 'NID Number (10 or 17 digits)'
                : lang === 'bn'
                ? 'জন্ম নিবন্ধন নম্বর (১৭ ডিজিট)'
                : 'Birth Registration Number (17 digits)'}
            </label>
            <input
              type="text"
              value={idNumber}
              onChange={(e) => setIdNumber(e.target.value)}
              className="w-full h-11 px-3 rounded-lg border border-outline-variant bg-surface text-on-surface font-semibold text-sm focus:outline-none focus:ring-2 focus:ring-emerald-green"
              required
            />
          </div>

          {/* Date of Birth */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold uppercase tracking-wider text-on-surface">
              {lang === 'bn' ? 'জন্ম তারিখ (YYYY-MM-DD)' : 'Date of Birth'}
            </label>
            <input
              type="date"
              value={dob}
              onChange={(e) => setDob(e.target.value)}
              className="w-full h-11 px-3 rounded-lg border border-outline-variant bg-surface text-on-surface font-semibold text-sm focus:outline-none focus:ring-2 focus:ring-emerald-green"
              required
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full h-11 rounded-lg bg-emerald-green text-white font-bold text-sm hover:bg-emerald-800 transition-colors flex items-center justify-center gap-2"
          >
            {loading ? (
              <span>Verifying with Govt Porichoy...</span>
            ) : (
              <>
                <span className="material-symbols-outlined text-lg">check_circle</span>
                <span>{lang === 'bn' ? 'যাচাই ও অ্যাকাউন্ট সম্পন্ন করুন' : 'Verify & Complete Registration'}</span>
              </>
            )}
          </button>
        </form>
      )}
    </div>
  );
};
