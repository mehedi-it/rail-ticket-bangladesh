import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useI18n } from '../i18n';
import { apiClient } from '../api';
import { Ticket, Download, XCircle, Wallet, AlertTriangle } from 'lucide-react';

export const DashboardPage: React.FC = () => {
  const { lang, t, formatNum, formatBdt } = useI18n();
  const [tickets, setTickets] = useState<any[]>([]);
  const [wallet, setWallet] = useState<{ balanceBdt: number; refunds: any[] }>({ balanceBdt: 0, refunds: [] });
  const [tab, setTab] = useState<'UPCOMING' | 'PAST' | 'CANCELLED'>('UPCOMING');
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [cancelPreview, setCancelPreview] = useState<{ pnr: string; refundBreakdown: any } | null>(null);

  const loadData = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const [tList, wData] = await Promise.all([apiClient.getUserTickets(), apiClient.getWallet()]);
      setTickets(Array.isArray(tList) ? tList : []);
      setWallet(wData);
    } catch {
      setErrorMsg(lang === 'bn' ? 'ডাটা লোড করা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।' : 'Could not load dashboard data. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    const onFocus = () => {
      if (document.visibilityState === 'visible') loadData();
    };
    window.addEventListener('focus', loadData);
    document.addEventListener('visibilitychange', onFocus);
    return () => {
      window.removeEventListener('focus', loadData);
      document.removeEventListener('visibilitychange', onFocus);
    };
  }, []);

  const todayStr = new Date().toISOString().split('T')[0];

  const filtered = tickets.filter((tk) => {
    if (tab === 'CANCELLED') return tk.status === 'CANCELLED' || tk.status === 'REFUNDED';
    if (tab === 'PAST') return tk.status === 'CONFIRMED' && tk.travelDate < todayStr;
    return (tk.status === 'CONFIRMED' || tk.status === 'HOLD') && tk.travelDate >= todayStr;
  });

  const handleOpenCancelPreview = async (pnr: string) => {
    try {
      const data = await apiClient.getCancelPreview(pnr);
      setCancelPreview({ pnr, refundBreakdown: data.refundBreakdown });
    } catch {}
  };

  const handleConfirmCancel = async () => {
    if (!cancelPreview) return;
    await apiClient.cancelTicket(cancelPreview.pnr);
    setCancelPreview(null);
    await loadData();
  };

  return (
    <div className="max-w-[1100px] mx-auto px-4 lg:px-8 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{t('nav_tickets')}</h1>
          <p className="text-sm text-gray-600">
            {lang === 'bn'
              ? 'আপনার ক্রয়কৃত, পূর্ববর্তী এবং বাতিলকৃত টিকিটের তালিকা'
              : 'Manage your upcoming, past, and cancelled/refunded tickets'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={loadData}
            disabled={loading}
            className="px-3.5 py-2 rounded-xl border border-[#006A4E]/30 bg-white hover:bg-[#ECFDF5] text-[#006A4E] text-xs font-bold disabled:opacity-50"
          >
            {lang === 'bn' ? 'রিফ্রেশ করুন' : 'Refresh'}
          </button>
          <div className="bg-[#ECFDF5] border border-[#006A4E]/20 rounded-xl px-4 py-2.5 flex items-center gap-3">
            <Wallet className="w-5 h-5 text-[#006A4E]" aria-hidden="true" />
            <div className="text-sm">
              <div className="text-xs text-gray-600">{lang === 'bn' ? 'ডেমো রিফান্ড ওয়ালেট' : 'Demo Refund Wallet'}</div>
              <div className="font-bold text-[#006A4E]">{formatBdt(wallet.balanceBdt)}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-gray-200 pb-2" role="tablist">
        {(
          [
            { id: 'UPCOMING', labelBn: 'আসন্ন যাত্রা', labelEn: 'Upcoming' },
            { id: 'PAST', labelBn: 'পূর্ববর্তী যাত্রা', labelEn: 'Past' },
            { id: 'CANCELLED', labelBn: 'বাতিল / রিফান্ড', labelEn: 'Cancelled / Refunded' },
          ] as const
        ).map((tb) => (
          <button
            key={tb.id}
            type="button"
            role="tab"
            aria-selected={tab === tb.id}
            onClick={() => setTab(tb.id)}
            className={`px-4 py-2 rounded-lg text-sm font-bold transition-colors ${
              tab === tb.id ? 'bg-[#006A4E] text-white' : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            {lang === 'bn' ? tb.labelBn : tb.labelEn}
          </button>
        ))}
      </div>

      {errorMsg && (
        <div role="alert" className="p-4 bg-red-50 border border-red-200 rounded-xl text-sm font-semibold text-red-700">
          {errorMsg}
        </div>
      )}

      {loading ? (
        <div className="py-12 text-center text-gray-500">{t('processing_msg')}...</div>
      ) : filtered.length === 0 ? (
        <div className="bg-white border border-gray-200 rounded-xl p-10 text-center space-y-4">
          <img src="/media/illustrations/empty-tickets.svg" alt="" className="h-28 mx-auto" />
          <h2 className="text-lg font-bold text-gray-900">
            {lang === 'bn' ? 'এই বিভাগে কোনো টিকিট নেই' : 'No Tickets in This Tab'}
          </h2>
          <Link to="/" className="inline-block px-5 py-2.5 bg-[#006A4E] text-white font-bold rounded-lg text-sm">
            {t('search_trains_btn')}
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((tk) => (
            <div key={tk.pnr} className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Ticket className="w-4 h-4 text-[#006A4E]" aria-hidden="true" />
                  <span className="font-bold text-gray-900">PNR: {tk.pnr}</span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                      tk.status === 'CONFIRMED'
                        ? 'bg-emerald-100 text-emerald-800'
                        : tk.status === 'CANCELLED' || tk.status === 'REFUNDED'
                        ? 'bg-red-100 text-red-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {tk.status}
                  </span>
                </div>
                <div className="text-base font-bold text-[#006A4E]">
                  {lang === 'bn' ? tk.trainNameBn : tk.trainNameEn} ({formatNum(tk.trainNumber)})
                </div>
                <div className="text-sm text-gray-600">
                  {lang === 'bn' ? `${tk.fromStationNameBn} ➔ ${tk.toStationNameBn}` : `${tk.fromStationNameEn} ➔ ${tk.toStationNameEn}`} •{' '}
                  {formatNum(tk.travelDate)} • {tk.coachCode} ({(tk.seats || []).join(', ')})
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="text-right mr-3">
                  <div className="text-xs text-gray-500">{t('total_payable')}</div>
                  <div className="font-bold text-gray-900">{formatBdt(tk.totalFare)}</div>
                </div>
                <Link
                  to={`/ticket/${tk.pnr}`}
                  className="px-3.5 py-2 bg-[#006A4E] text-white font-bold rounded-lg text-sm"
                >
                  {lang === 'bn' ? 'টিকিট দেখুন' : 'View Pass'}
                </Link>
                <a
                  href={apiClient.getPdfUrl(tk.pnr)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-2 border border-gray-300 rounded-lg text-sm font-semibold text-gray-700 hover:bg-gray-50 inline-flex items-center gap-1"
                >
                  <Download className="w-4 h-4" aria-hidden="true" />
                  <span>PDF</span>
                </a>
                {tk.status === 'CONFIRMED' && (
                  <button
                    type="button"
                    onClick={() => handleOpenCancelPreview(tk.pnr)}
                    className="px-3 py-2 border border-red-200 text-red-700 hover:bg-red-50 rounded-lg text-sm font-bold inline-flex items-center gap-1"
                  >
                    <XCircle className="w-4 h-4" aria-hidden="true" />
                    <span>{lang === 'bn' ? 'বাতিল' : 'Cancel'}</span>
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Refund Tier Preview Modal */}
      {cancelPreview && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center gap-2 text-amber-700 font-bold text-lg">
              <AlertTriangle className="w-5 h-5" aria-hidden="true" />
              <span>{lang === 'bn' ? 'টিকিট বাতিল ও রিফান্ড হিসাব' : 'Cancel Ticket & Refund Preview'}</span>
            </div>
            <div className="bg-slate-50 border border-gray-200 rounded-xl p-4 space-y-2 text-sm">
              <div className="flex justify-between">
                <span>{lang === 'bn' ? 'পিএনআর:' : 'PNR:'}</span>
                <strong>{cancelPreview.pnr}</strong>
              </div>
              <div className="flex justify-between">
                <span>{lang === 'bn' ? 'কর্তন (%):' : 'Deduction (%):'}</span>
                <strong>{formatNum(cancelPreview.refundBreakdown.deductionPercentage)}%</strong>
              </div>
              <div className="flex justify-between">
                <span>{lang === 'bn' ? 'কর্তিত অর্থ:' : 'Deduction Amount:'}</span>
                <strong>{formatBdt(cancelPreview.refundBreakdown.deductionAmount)}</strong>
              </div>
              <div className="flex justify-between text-base font-bold text-[#006A4E] border-t border-gray-200 pt-2">
                <span>{lang === 'bn' ? 'প্রাপ্য রিফান্ড:' : 'Net Refund:'}</span>
                <span>{formatBdt(cancelPreview.refundBreakdown.refundAmount)}</span>
              </div>
              <p className="text-xs text-gray-600 pt-1">
                {lang === 'bn' ? cancelPreview.refundBreakdown.reasonBn : cancelPreview.refundBreakdown.reasonEn}
              </p>
            </div>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setCancelPreview(null)}
                className="flex-1 py-2.5 border border-gray-300 rounded-lg font-bold text-sm"
              >
                {lang === 'bn' ? 'ফিরে যান' : 'Keep Ticket'}
              </button>
              <button
                type="button"
                onClick={handleConfirmCancel}
                className="flex-1 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-lg font-bold text-sm"
              >
                {lang === 'bn' ? 'বাতিল নিশ্চিত করুন' : 'Confirm Cancel'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
