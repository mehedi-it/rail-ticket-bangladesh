import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useI18n } from '../i18n';
import { apiClient } from '../api';

export const RegistrationPage: React.FC = () => {
  const { lang } = useI18n();
  const navigate = useNavigate();

  const [step, setStep] = useState<1 | 2>(1);
  const [mobile, setMobile] = useState('01712345678');
  const [otp, setOtp] = useState('123456');
  const [idType, setIdType] = useState<'NID' | 'BRN'>('NID');
  const [idNumber, setIdNumber] = useState('5918274821');
  const [dob, setDob] = useState('1988-05-24');
  const [fullNameEn, setFullNameEn] = useState('Kazi Nazrul Islam');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleStep1Submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!mobile || mobile.length < 11) {
      setError(lang === 'bn' ? 'সঠিক ১১ ডিজিটের মোবাইল নম্বর দিন' : 'Enter a valid 11-digit mobile number');
      return;
    }
    setError(null);
    setStep(2);
  };

  const handleStep2Submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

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
      if (!res.ok) {
        throw new Error(data.error || 'Identity verification failed with Election Commission / BDRIS');
      }

      // Persist verified citizen session
      localStorage.setItem('br_citizen_token', data.token);
      localStorage.setItem('br_citizen_user', JSON.stringify(data.user));

      alert(
        lang === 'bn'
          ? 'অভিনন্দন! আপনার পরিচয় সফলভাবে যাচাই ও নিবন্ধিত হয়েছে।'
          : 'Congratulations! Your national identity has been verified & registered.'
      );

      navigate('/');
    } catch (err: any) {
      setError(err.message || 'Verification failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto py-8">
      <div className="bg-surface-container-lowest border border-outline-variant rounded-2xl p-6 sm:p-8 shadow-sm space-y-6">
        {/* Header */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary-container text-xs font-bold text-on-primary-container">
            <span className="material-symbols-outlined text-sm">verified_user</span>
            <span>{lang === 'bn' ? 'এককালীন নাগরিক নিবন্ধন' : 'One-Time Citizen KYC Verification'}</span>
          </div>
          <h2 className="font-headline text-2xl font-bold text-on-surface">
            {lang === 'bn' ? 'বাংলাদেশ রেলওয়ে অ্যাকাউন্ট নিবন্ধন' : 'Bangladesh Railway Account Registration'}
          </h2>
          <p className="text-xs text-on-surface-variant max-w-md mx-auto">
            {lang === 'bn'
              ? 'নিবন্ধনের সময় পরিচয়পত্র একবারই যাচাই করা হয়। এরপর টিকিট কাটার সময় বারবার এনআইডি দিতে হবে না।'
              : 'Identity verification occurs strictly once at registration. You never need to enter NID again while booking.'}
          </p>
        </div>

        {error && (
          <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-xs font-medium">
            {error}
          </div>
        )}

        {/* Step Indicator */}
        <div className="flex items-center justify-center gap-4 text-xs font-bold">
          <div className={`flex items-center gap-1.5 ${step === 1 ? 'text-emerald-green' : 'text-on-surface-variant'}`}>
            <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs ${step === 1 ? 'bg-emerald-green text-white' : 'bg-surface-container'}`}>1</span>
            <span>{lang === 'bn' ? 'মোবাইল ও ওটিপি' : 'Mobile & OTP'}</span>
          </div>
          <span className="text-outline">→</span>
          <div className={`flex items-center gap-1.5 ${step === 2 ? 'text-emerald-green' : 'text-on-surface-variant'}`}>
            <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs ${step === 2 ? 'bg-emerald-green text-white' : 'bg-surface-container'}`}>2</span>
            <span>{lang === 'bn' ? 'এনআইডি / জন্ম নিবন্ধন' : 'NID / Birth Certificate'}</span>
          </div>
        </div>

        {/* Step 1: Mobile + OTP */}
        {step === 1 && (
          <form onSubmit={handleStep1Submit} className="space-y-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-on-surface uppercase tracking-wider">
                {lang === 'bn' ? 'মোবাইল নম্বর' : 'Mobile Number'}
              </label>
              <input
                type="tel"
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
                placeholder="01XXXXXXXXX"
                className="w-full h-11 px-3 rounded-lg border border-outline-variant bg-surface text-on-surface text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-green"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-on-surface uppercase tracking-wider">
                {lang === 'bn' ? 'এসএমএস ওটিপি কোড (টেস্ট কোড: 123456)' : 'SMS OTP Code (Test Code: 123456)'}
              </label>
              <input
                type="text"
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                placeholder="123456"
                className="w-full h-11 px-3 rounded-lg border border-outline-variant bg-surface text-on-surface text-sm font-bold tracking-widest text-center focus:outline-none focus:ring-2 focus:ring-emerald-green"
                required
              />
            </div>

            <button
              type="submit"
              className="w-full h-11 rounded-lg bg-emerald-green text-white font-bold text-sm hover:bg-emerald-800 transition-colors"
            >
              {lang === 'bn' ? 'পরবর্তী ধাপ (পরিচয় যাচাই)' : 'Proceed to Identity Verification'}
            </button>
          </form>
        )}

        {/* Step 2: NID / BRN + DOB */}
        {step === 2 && (
          <form onSubmit={handleStep2Submit} className="space-y-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-on-surface uppercase tracking-wider">
                {lang === 'bn' ? 'পরিচয়পত্রের ধরন' : 'Identification Document Type'}
              </label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setIdType('NID')}
                  className={`h-11 rounded-lg border text-xs font-bold flex items-center justify-center gap-1.5 transition-colors ${
                    idType === 'NID'
                      ? 'border-emerald-green bg-primary-container text-emerald-green'
                      : 'border-outline-variant bg-surface text-on-surface'
                  }`}
                >
                  <span className="material-symbols-outlined text-sm">badge</span>
                  <span>{lang === 'bn' ? 'জাতীয় পরিচয়পত্র (NID)' : 'National ID (NID)'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIdType('BRN')}
                  className={`h-11 rounded-lg border text-xs font-bold flex items-center justify-center gap-1.5 transition-colors ${
                    idType === 'BRN'
                      ? 'border-emerald-green bg-primary-container text-emerald-green'
                      : 'border-outline-variant bg-surface text-on-surface'
                  }`}
                >
                  <span className="material-symbols-outlined text-sm">child_care</span>
                  <span>{lang === 'bn' ? 'জন্ম নিবন্ধন (BRN)' : 'Birth Certificate (BRN)'}</span>
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-on-surface uppercase tracking-wider">
                {idType === 'NID' ? (lang === 'bn' ? '১০ বা ১৭ ডিজিটের এনআইডি নম্বর' : '10 or 17-digit NID Number') : (lang === 'bn' ? '১৭ ডিজিটের জন্ম নিবন্ধন নম্বর' : '17-digit Birth Registration Number')}
              </label>
              <input
                type="text"
                value={idNumber}
                onChange={(e) => setIdNumber(e.target.value)}
                placeholder={idType === 'NID' ? '5918274821' : '20051234567890123'}
                className="w-full h-11 px-3 rounded-lg border border-outline-variant bg-surface text-on-surface text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-green"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-on-surface uppercase tracking-wider">
                {lang === 'bn' ? 'জন্ম তারিখ (এনআইডি অনুযায়ী)' : 'Date of Birth (As per ID)'}
              </label>
              <input
                type="date"
                value={dob}
                onChange={(e) => setDob(e.target.value)}
                className="w-full h-11 px-3 rounded-lg border border-outline-variant bg-surface text-on-surface text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-green"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-on-surface uppercase tracking-wider">
                {lang === 'bn' ? 'পুরো নাম (ইংরেজিতে)' : 'Full Name (in English)'}
              </label>
              <input
                type="text"
                value={fullNameEn}
                onChange={(e) => setFullNameEn(e.target.value)}
                className="w-full h-11 px-3 rounded-lg border border-outline-variant bg-surface text-on-surface text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-green"
                required
              />
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="w-1/3 h-11 rounded-lg border border-outline-variant text-xs font-bold text-on-surface hover:bg-surface-container"
              >
                {lang === 'bn' ? 'পূর্ববর্তী' : 'Back'}
              </button>
              <button
                type="submit"
                disabled={loading}
                className="w-2/3 h-11 rounded-lg bg-emerald-green text-white font-bold text-sm hover:bg-emerald-800 disabled:opacity-50 transition-colors flex items-center justify-center gap-2"
              >
                {loading && <span className="material-symbols-outlined animate-spin text-sm">progress_activity</span>}
                <span>{lang === 'bn' ? 'যাচাই ও সম্পন্ন করুন' : 'Verify & Complete'}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
