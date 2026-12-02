import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useI18n } from '../i18n';
import { apiClient, CoachSeatInfo } from '../api';
import { CLASS_GUIDE } from '@rail-bd/core-rules';
import { AlertCircle, ArrowUp, ArrowDown, Clock, RefreshCw } from 'lucide-react';

export const SeatSelectionPage: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { lang, t, formatNum, formatBdt } = useI18n();

  const state = (location.state as any) || {};
  const train = state.train || {
    trainId: 'sonar-bangla-788',
    trainNumber: '788',
    nameEn: 'Sonar Bangla Express',
    nameBn: 'সোনার বাংলা এক্সপ্রেস',
    gaugeType: 'MG',
    fromStation: 'dhaka-kamalapur',
    toStation: 'chattogram',
    fromStationNameEn: 'Dhaka Kamalapur',
    fromStationNameBn: 'ঢাকা কমলাপুর',
    toStationNameEn: 'Chattogram',
    toStationNameBn: 'চট্টগ্রাম',
    travelDate: new Date(Date.now() + 86400000).toISOString().split('T')[0],
    segmentMask: 15,
  };
  const selectedClass: string = state.selectedClass || 'S_CHAIR';
  const baseFare: number = state.baseFare || 405;
  const totalFarePerSeat: number = state.totalFarePerSeat || 405;

  const coaches = ['KA', 'KHA', 'GA', 'GHA'];
  const [coachCode, setCoachCode] = useState<string>(state.coachCode || 'GA');
  const [seats, setSeats] = useState<CoachSeatInfo[]>([]);
  const [selectedSeats, setSelectedSeats] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [holding, setHolding] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const gauge: 'MG' | 'BG' = train.gaugeType === 'BG' ? 'BG' : 'MG';
  const classInfo = CLASS_GUIDE.find((c) => c.code === selectedClass);

  const loadLayout = async () => {
    try {
      const data = await apiClient.getCoachLayout(
        train.trainId,
        coachCode,
        selectedClass,
        gauge,
        train.travelDate,
        train.segmentMask || 15
      );
      setSeats(data.seats || []);
      setLoading(false);
    } catch {
      setErrorMsg(lang === 'bn' ? 'কোচের আসন বিন্যাস লোড করা যায়নি।' : 'Could not load coach layout.');
      setLoading(false);
    }
  };

  useEffect(() => {
    setLoading(true);
    setSelectedSeats([]);
    loadLayout();
    const timer = setInterval(loadLayout, 5000);
    return () => clearInterval(timer);
  }, [coachCode, train.trainId, train.travelDate]);

  const toggleSeat = (seat: CoachSeatInfo) => {
    if (seat.status !== 'AVAILABLE') return;
    setErrorMsg('');
    if (selectedSeats.includes(seat.seatId)) {
      setSelectedSeats((prev) => prev.filter((id) => id !== seat.seatId));
    } else {
      if (selectedSeats.length >= 4) {
        setErrorMsg(
          lang === 'bn'
            ? 'একবারে সর্বোচ্চ ৪টি আসন নির্বাচন করা যায়।'
            : 'You can select up to 4 seats per booking.'
        );
        return;
      }
      setSelectedSeats((prev) => [...prev, seat.seatId]);
    }
  };

  const handleProceed = async () => {
    if (selectedSeats.length === 0) return;
    setHolding(true);
    setErrorMsg('');
    try {
      const savedCitizen = (() => {
        try {
          return JSON.parse(localStorage.getItem('rail_bd_citizen') || 'null');
        } catch {
          return null;
        }
      })();
      const holdRes = await apiClient.holdSeats({
        trainId: train.trainId,
        travelDate: train.travelDate,
        coachCode,
        coachClass: selectedClass,
        seats: selectedSeats,
        segmentMask: train.segmentMask || 15,
        userId: savedCitizen?.id || 'user_citizen_01',
        fromStationId: train.fromStation || 'dhaka-kamalapur',
        toStationId: train.toStation || 'chattogram',
        baseFare,
      });

      navigate('/book/passengers', {
        state: {
          pnr: holdRes.pnr,
          holdExpiresAt: holdRes.ticket?.holdExpiresAt || Date.now() + 5 * 60 * 1000,
          train,
          coachCode,
          selectedClass,
          selectedSeats,
          baseFare,
          totalFarePerSeat,
          ticket: holdRes.ticket,
        },
      });
    } catch (err: any) {
      setErrorMsg(err.message || t('seat_taken_msg'));
      setSelectedSeats([]);
      await loadLayout();
    } finally {
      setHolding(false);
    }
  };

  // Group seats into rows for 2+2 (MG) or 2+3 (BG)
  const rowsMap = new Map<number, CoachSeatInfo[]>();
  for (const s of seats) {
    const r = s.row || 1;
    if (!rowsMap.has(r)) rowsMap.set(r, []);
    rowsMap.get(r)!.push(s);
  }
  const rows = Array.from(rowsMap.entries()).sort((a, b) => a[0] - b[0]);

  return (
    <div className="max-w-[1200px] mx-auto px-4 lg:px-8 py-6 pb-28 md:pb-10 space-y-6">
      {/* Train Banner */}
      <div className="bg-white border border-gray-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4 shadow-sm">
        <div>
          <h1 className="text-xl font-bold text-[#006A4E]">
            {lang === 'bn'
              ? `${train.nameBn} (${formatNum(train.trainNumber)}) — আসন নির্বাচন`
              : `${train.nameEn} (${train.trainNumber}) — Select Seats`}
          </h1>
          <p className="text-sm text-gray-600 mt-1">
            {lang === 'bn'
              ? `${train.fromStationNameBn || train.fromStation} ➔ ${train.toStationNameBn || train.toStation} • ${formatNum(train.travelDate)} • ${classInfo?.nameBn || selectedClass}`
              : `${train.fromStationNameEn || train.fromStation} ➔ ${train.toStationNameEn || train.toStation} • ${train.travelDate} • ${classInfo?.nameEn || selectedClass}`}
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-200 px-3 py-2 rounded-lg">
          <Clock className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{lang === 'bn' ? 'আসন নির্বাচনের পর ৫ মিনিট সংরক্ষিত থাকবে' : 'Seats held for 5 minutes during checkout'}</span>
        </div>
      </div>

      {errorMsg && (
        <div role="alert" className="bg-red-50 border border-red-200 rounded-xl p-4 flex items-center gap-3 text-red-800 font-semibold">
          <AlertCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Coach Selector & Seat Grid */}
        <div className="lg:col-span-8 bg-white border border-gray-200 rounded-xl p-5 shadow-sm space-y-5">
          {/* Coach Tabs */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 pb-4">
            <div className="flex flex-wrap gap-2" role="tablist" aria-label="Coach Selection">
              {coaches.map((c) => (
                <button
                  key={c}
                  type="button"
                  role="tab"
                  aria-selected={coachCode === c}
                  onClick={() => setCoachCode(c)}
                  className={`px-4 py-2 rounded-lg font-bold text-sm transition-colors ${
                    coachCode === c
                      ? 'bg-[#006A4E] text-white'
                      : 'bg-slate-100 text-gray-700 hover:bg-slate-200'
                  }`}
                >
                  {lang === 'bn' ? `কোচ ${c}` : `Coach ${c}`}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={loadLayout}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#006A4E] hover:underline"
            >
              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{lang === 'bn' ? 'রিফ্রেশ' : 'Refresh'}</span>
            </button>
          </div>

          {/* Legend */}
          <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-gray-700 bg-slate-50 p-3 rounded-lg">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-4 h-4 rounded bg-white border-2 border-[#006A4E]" />
              {t('seat_available')}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-4 h-4 rounded bg-[#006A4E]" />
              {t('seat_selected')}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-4 h-4 rounded bg-amber-200 border border-amber-400" />
              {t('seat_held')}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-4 h-4 rounded bg-gray-300" />
              {t('seat_booked')}
            </span>
            <span className="ml-auto inline-flex items-center gap-1 text-gray-500">
              <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
              {lang === 'bn' ? 'সামনেমুখী' : 'Forward'}
              <ArrowDown className="w-3.5 h-3.5 ml-2" aria-hidden="true" />
              {lang === 'bn' ? 'পিছনমুখী' : 'Backward'}
            </span>
          </div>

          {/* Seat Grid */}
          {loading ? (
            <div className="py-12 text-center text-gray-500 font-medium">{t('processing_msg')}...</div>
          ) : (
            <div className="max-w-md mx-auto space-y-2.5 py-2">
              {rows.map(([rowNum, rowSeats]) => {
                const sorted = [...rowSeats].sort((a, b) => (a.column || 0) - (b.column || 0));
                const leftSeats = sorted.slice(0, 2);
                const rightSeats = sorted.slice(2);
                return (
                  <div key={rowNum} className="flex items-center justify-between gap-6">
                    <div className="flex gap-2">
                      {leftSeats.map((s) => {
                        const isSelected = selectedSeats.includes(s.seatId);
                        const isAvailable = s.status === 'AVAILABLE';
                        return (
                          <button
                            key={s.seatId}
                            type="button"
                            disabled={!isAvailable}
                            onClick={() => toggleSeat(s)}
                            aria-label={`${s.seatId} ${s.status} ${s.facing || ''}`}
                            className={`w-14 h-12 rounded-lg text-xs font-bold flex flex-col items-center justify-center border transition-all focus:outline-none focus:ring-2 focus:ring-[#006A4E] ${
                              isSelected
                                ? 'bg-[#006A4E] text-white border-[#006A4E]'
                                : s.status === 'AVAILABLE'
                                ? 'bg-white text-gray-900 border-[#006A4E] hover:bg-[#ECFDF5]'
                                : s.status === 'HELD'
                                ? 'bg-amber-100 text-amber-800 border-amber-300 cursor-not-allowed'
                                : 'bg-gray-200 text-gray-500 border-gray-300 cursor-not-allowed'
                            }`}
                          >
                            <span>{s.seatId}</span>
                            <span className="text-[10px] opacity-75">
                              {s.facing === 'BACKWARD' ? '↓' : '↑'}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    <div className="text-[10px] font-bold text-gray-400 select-none">
                      R{rowNum}
                    </div>

                    <div className="flex gap-2">
                      {rightSeats.map((s) => {
                        const isSelected = selectedSeats.includes(s.seatId);
                        const isAvailable = s.status === 'AVAILABLE';
                        return (
                          <button
                            key={s.seatId}
                            type="button"
                            disabled={!isAvailable}
                            onClick={() => toggleSeat(s)}
                            aria-label={`${s.seatId} ${s.status} ${s.facing || ''}`}
                            className={`w-14 h-12 rounded-lg text-xs font-bold flex flex-col items-center justify-center border transition-all focus:outline-none focus:ring-2 focus:ring-[#006A4E] ${
                              isSelected
                                ? 'bg-[#006A4E] text-white border-[#006A4E]'
                                : s.status === 'AVAILABLE'
                                ? 'bg-white text-gray-900 border-[#006A4E] hover:bg-[#ECFDF5]'
                                : s.status === 'HELD'
                                ? 'bg-amber-100 text-amber-800 border-amber-300 cursor-not-allowed'
                                : 'bg-gray-200 text-gray-500 border-gray-300 cursor-not-allowed'
                            }`}
                          >
                            <span>{s.seatId}</span>
                            <span className="text-[10px] opacity-75">
                              {s.facing === 'BACKWARD' ? '↓' : '↑'}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Selection Summary & Class Preview */}
        <aside className="lg:col-span-4 space-y-4">
          <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm space-y-4">
            <h2 className="text-lg font-bold text-gray-900 border-b border-gray-100 pb-3">
              {lang === 'bn' ? 'নির্বাচিত আসন ও ভাড়া' : 'Selected Seats & Fare'}
            </h2>

            {selectedSeats.length === 0 ? (
              <p className="text-sm text-gray-500 py-4 text-center">
                {lang === 'bn' ? 'বাম পাশের মানচিত্র থেকে ১–৪টি আসন নির্বাচন করুন।' : 'Select 1–4 seats from the coach layout.'}
              </p>
            ) : (
              <div className="space-y-3">
                <div className="flex flex-wrap gap-2">
                  {selectedSeats.map((s) => (
                    <span key={s} className="px-3 py-1 bg-[#ECFDF5] text-[#006A4E] font-bold rounded-full text-sm">
                      {s}
                    </span>
                  ))}
                </div>
                <div className="flex justify-between text-sm pt-2 border-t border-gray-100">
                  <span className="text-gray-600">{lang === 'bn' ? 'প্রতি আসন:' : 'Per Seat:'}</span>
                  <span className="font-bold">{formatBdt(totalFarePerSeat)}</span>
                </div>
                <div className="flex justify-between text-base font-bold text-[#006A4E]">
                  <span>{lang === 'bn' ? 'মোট (আনুমানিক):' : 'Estimated Total:'}</span>
                  <span>{formatBdt(totalFarePerSeat * selectedSeats.length)}</span>
                </div>
              </div>
            )}

            <button
              type="button"
              disabled={selectedSeats.length === 0 || holding}
              onClick={handleProceed}
              className="hidden md:block w-full py-3 bg-[#006A4E] hover:bg-[#00523C] disabled:bg-[#8FB3A4] text-white font-bold rounded-lg transition-colors"
            >
              {holding ? t('processing_msg') : t('btn_proceed_passengers')}
            </button>
          </div>

          {classInfo && (
            <div className="bg-slate-50 border border-gray-200 rounded-xl p-4 text-sm space-y-1">
              <div className="font-bold text-gray-900">{lang === 'bn' ? classInfo.nameBn : classInfo.nameEn}</div>
              <div className="text-gray-600">{lang === 'bn' ? classInfo.descBn : classInfo.descEn}</div>
            </div>
          )}
        </aside>
      </div>

      {/* Mobile Sticky Bottom Action Bar */}
      <div className="md:hidden fixed bottom-0 inset-x-0 bg-white border-t border-gray-200 p-4 shadow-lg flex items-center justify-between gap-4 z-40">
        <div>
          <div className="text-xs text-gray-500">
            {formatNum(selectedSeats.length)} {lang === 'bn' ? 'টি আসন নির্বাচিত' : 'seat(s) selected'}
          </div>
          <div className="text-base font-bold text-[#006A4E]">
            {formatBdt(totalFarePerSeat * selectedSeats.length)}
          </div>
        </div>
        <button
          type="button"
          disabled={selectedSeats.length === 0 || holding}
          onClick={handleProceed}
          className="px-5 py-3 bg-[#006A4E] disabled:bg-[#8FB3A4] text-white font-bold rounded-lg text-sm"
        >
          {holding ? '...' : t('btn_proceed_passengers')}
        </button>
      </div>
    </div>
  );
};
