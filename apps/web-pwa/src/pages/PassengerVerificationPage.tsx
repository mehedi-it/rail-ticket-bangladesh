import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useI18n } from '../i18n';
import { calculatePassengerFare } from '@rail-bd/core-rules';
import { ShieldCheck, Clock, UserCheck } from 'lucide-react';

interface PassengerFormItem {
  seatNumber: string;
  name: string;
  nidLast4: string;
  mobile: string;
  passengerType: 'ADULT' | 'CHILD' | 'SENIOR';
}

export const PassengerVerificationPage: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { lang, t, formatNum, formatBdt } = useI18n();

  const state = (location.state as any) || {};
  const pnr: string = state.pnr || 'BDDEMO';
  const holdExpiresAt: number = state.holdExpiresAt || Date.now() + 5 * 60 * 1000;
  const selectedSeats: string[] = state.selectedSeats || ['GA-6'];
  const selectedClass: string = state.selectedClass || 'S_CHAIR';
  const baseFare: number = state.baseFare || 405;
  const train = state.train || {
    trainNumber: '788',
    nameEn: 'Sonar Bangla Express',
    nameBn: 'সোনার বাংলা এক্সপ্রেস',
    travelDate: new Date(Date.now() + 86400000).toISOString().split('T')[0],
  };

  const savedCitizen = (() => {
    try {
      return JSON.parse(localStorage.getItem('rail_bd_citizen') || 'null');
    } catch {
      return null;
    }
  })();

  const [passengers, setPassengers] = useState<PassengerFormItem[]>(() =>
    selectedSeats.map((seat, idx) =>
      idx === 0
        ? {
            seatNumber: seat,
            name: savedCitizen?.fullNameEn || 'Kazi Nazrul Islam',
            nidLast4: savedCitizen?.idLast4 || '7482',
            mobile: savedCitizen?.mobile || '01712345678',
            passengerType: 'ADULT',
          }
        : {
            seatNumber: seat,
            name: '',
            nidLast4: '',
            mobile: savedCitizen?.mobile || '01712345678',
            passengerType: 'ADULT',
          }
    )
  );

  const [secondsLeft, setSecondsLeft] = useState(Math.max(0, Math.floor((holdExpiresAt - Date.now()) / 1000)));

  useEffect(() => {
    const timer = setInterval(() => {
      setSecondsLeft(Math.max(0, Math.floor((holdExpiresAt - Date.now()) / 1000)));
    }, 1000);
    return () => clearInterval(timer);
  }, [holdExpiresAt]);

  const fareBreakdowns = passengers.map((p) =>
    calculatePassengerFare({
      baseFare,
      coachClass: selectedClass,
      passengerType: p.passengerType,
      includeBedding: ['AC_B', 'F_BERTH'].includes(selectedClass),
    })
  );

  const totalBase = fareBreakdowns.reduce((s, f) => s + f.adjustedBaseFare, 0);
  const totalVat = fareBreakdowns.reduce((s, f) => s + f.vatAmount, 0);
  const totalBedding = fareBreakdowns.reduce((s, f) => s + f.beddingCharge, 0);
  const grandTotal = fareBreakdowns.reduce((s, f) => s + f.totalFare, 0);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = passengers.map((p, idx) => ({
      ...p,
      name: p.name.trim() || `Co-Passenger ${idx + 1}`,
      nidLast4: p.nidLast4.trim() || '0000',
    }));

    navigate('/book/checkout', {
      state: {
        pnr,
        holdExpiresAt,
        train,
        coachCode: state.coachCode || 'GA',
        selectedClass,
        selectedSeats,
        passengers: cleaned,
        fareSummary: {
          baseFare: totalBase,
          vat: totalVat,
          bedding: totalBedding,
          total: grandTotal,
        },
      },
    });
  };

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;

  return (
    <div className="max-w-[1000px] mx-auto px-4 lg:px-8 py-6 pb-28 md:pb-10 space-y-6">
      <div className="bg-white border border-gray-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4 shadow-sm">
        <div>
          <h1 className="text-xl font-bold text-[#006A4E]">{t('nid_verification_title')}</h1>
          <p className="text-sm text-gray-600 mt-1">{t('nid_verification_desc')}</p>
        </div>
        <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-amber-50 border border-amber-200 rounded-lg text-sm font-bold text-amber-800">
          <Clock className="w-4 h-4" aria-hidden="true" />
          <span>
            {formatNum(String(mins).padStart(2, '0'))}:{formatNum(String(secs).padStart(2, '0'))}
          </span>
        </div>
      </div>

      <form id="passenger-form" onSubmit={handleSubmit} className="space-y-4">
        {passengers.map((p, idx) => {
          const fare = fareBreakdowns[idx];
          const isPrimary = idx === 0;
          return (
            <div
              key={p.seatNumber}
              className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 pb-3">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-1 bg-[#006A4E] text-white text-xs font-bold rounded">
                    {p.seatNumber}
                  </span>
                  <span className="font-bold text-gray-900">
                    {isPrimary
                      ? lang === 'bn'
                        ? 'যাত্রী ১ (প্রাথমিক অ্যাকাউন্ট)'
                        : 'Passenger 1 (Primary Account)'
                      : lang === 'bn'
                      ? `সহযাত্রী ${formatNum(idx + 1)}`
                      : `Co-Passenger ${idx + 1}`}
                  </span>
                </div>

                {isPrimary ? (
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">
                    <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{lang === 'bn' ? 'অ্যাকাউন্ট এনআইডি যাচাইকৃত' : 'NID Verified on Account'}</span>
                  </span>
                ) : (
                  <span className="text-sm font-bold text-[#006A4E]">
                    {formatBdt(fare.totalFare)}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">
                    {t('full_name')}
                  </label>
                  <input
                    type="text"
                    readOnly={isPrimary}
                    required
                    value={p.name}
                    onChange={(e) => {
                      const next = [...passengers];
                      next[idx].name = e.target.value;
                      setPassengers(next);
                    }}
                    placeholder={lang === 'bn' ? 'যাত্রীর নাম লিখুন' : 'Enter passenger name'}
                    className={`w-full px-3 py-2 border rounded-lg text-base ${
                      isPrimary ? 'bg-slate-100 text-gray-700 border-gray-200' : 'bg-white border-gray-300'
                    }`}
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">
                    {lang === 'bn' ? 'যাত্রীর ধরন' : 'Passenger Type'}
                  </label>
                  <select
                    value={p.passengerType}
                    onChange={(e) => {
                      const next = [...passengers];
                      next[idx].passengerType = e.target.value as any;
                      setPassengers(next);
                    }}
                    className="w-full px-3 py-2 bg-white border border-gray-300 rounded-lg text-base"
                  >
                    <option value="ADULT">{lang === 'bn' ? 'প্রাপ্তবয়স্ক (পূর্ণ ভাড়া)' : 'Adult (Full Fare)'}</option>
                    <option value="CHILD">{lang === 'bn' ? 'শিশু (৩-১২ বছর — ৬৬%)' : 'Child (3-12 yrs — 66%)'}</option>
                    <option value="SENIOR">{lang === 'bn' ? 'বয়স্ক নাগরিক (২৫% ছাড়)' : 'Senior Citizen (25% off)'}</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">
                    {isPrimary
                      ? lang === 'bn'
                        ? 'এনআইডি শেষ ৪ সংখ্যা'
                        : 'NID Last 4 Digits'
                      : lang === 'bn'
                      ? 'পরিচয়পত্র / জন্ম নিবন্ধন (শেষ ৪ সংখ্যা)'
                      : 'NID / BRN (Last 4 Digits)'}
                  </label>
                  <input
                    type="text"
                    readOnly={isPrimary}
                    maxLength={4}
                    value={p.nidLast4}
                    onChange={(e) => {
                      const next = [...passengers];
                      next[idx].nidLast4 = e.target.value.replace(/\D/g, '').slice(0, 4);
                      setPassengers(next);
                    }}
                    placeholder="e.g. 4821"
                    className={`w-full px-3 py-2 border rounded-lg text-base ${
                      isPrimary ? 'bg-slate-100 text-gray-700 border-gray-200' : 'bg-white border-gray-300'
                    }`}
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between text-xs text-gray-600 pt-2 border-t border-gray-100">
                <span>
                  {lang === 'bn' ? 'প্রদেয় ভাড়া (ভ্যাট/বেডিং সহ):' : 'Seat Fare (incl. VAT/Bedding):'}{' '}
                  <strong className="text-[#006A4E] text-sm">{formatBdt(fare.totalFare)}</strong>
                </span>
                {fare.discountApplied > 0 && (
                  <span className="text-emerald-700 font-semibold">
                    {lang === 'bn' ? `ছাড় প্রযোজ্য: ${formatBdt(fare.discountApplied)}` : `Concession applied: ${formatBdt(fare.discountApplied)}`}
                  </span>
                )}
              </div>
            </div>
          );
        })}

        <div className="hidden md:flex items-center justify-between bg-white border border-gray-200 rounded-xl p-5 shadow-sm">
          <div>
            <div className="text-sm text-gray-600">{t('total_payable')}</div>
            <div className="text-2xl font-bold text-[#006A4E]">{formatBdt(grandTotal)}</div>
          </div>
          <button
            type="submit"
            className="px-6 py-3 bg-[#006A4E] hover:bg-[#00523C] text-white font-bold rounded-lg inline-flex items-center gap-2"
          >
            <UserCheck className="w-5 h-5" aria-hidden="true" />
            <span>{t('btn_proceed_payment')}</span>
          </button>
        </div>
      </form>

      {/* Mobile Sticky Bottom Action Bar */}
      <div className="md:hidden fixed bottom-0 inset-x-0 bg-white border-t border-gray-200 p-4 shadow-lg flex items-center justify-between gap-4 z-40">
        <div>
          <div className="text-xs text-gray-500">{t('total_payable')}</div>
          <div className="text-base font-bold text-[#006A4E]">{formatBdt(grandTotal)}</div>
        </div>
        <button
          type="submit"
          form="passenger-form"
          className="px-5 py-3 bg-[#006A4E] text-white font-bold rounded-lg text-sm"
        >
          {t('btn_proceed_payment')}
        </button>
      </div>
    </div>
  );
};
