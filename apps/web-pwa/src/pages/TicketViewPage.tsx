import React, { useEffect, useState } from 'react';
import { useParams, useLocation, Link } from 'react-router-dom';
import QRCode from 'qrcode';
import { useI18n } from '../i18n';
import { apiClient } from '../api';
import { DESIGN_TOKENS } from '@rail-bd/core-rules';
import { Download, Wallet, Share2, Mail, RefreshCw, CheckCircle2 } from 'lucide-react';

export const TicketViewPage: React.FC = () => {
  const { pnr = 'BDDEMO' } = useParams();
  const location = useLocation();
  const { lang, t, formatNum, formatBdt } = useI18n();

  const [ticket, setTicket] = useState<any>((location.state as any)?.ticket || null);
  const [qrText, setQrText] = useState('');
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [shareNote, setShareNote] = useState('');

  const loadTicket = async () => {
    const res = await apiClient.getTicket(pnr);
    if (res?.ticket) {
      setTicket(res.ticket);
      const payload = res.qrText || res.ticket.qrPayload || `BR1:${pnr}:DEMO`;
      setQrText(payload);
      const url = await QRCode.toDataURL(payload, { width: 220, margin: 1 });
      setQrDataUrl(url);
    }
  };

  useEffect(() => {
    loadTicket();
    const interval = setInterval(loadTicket, 30000);
    return () => clearInterval(interval);
  }, [pnr]);

  const handleWalletPass = () => {
    if (!ticket) return;
    const passData = {
      format: 'rail-bd-demo-wallet-pass-v1',
      pnr: ticket.pnr,
      train: `${ticket.trainNameEn} (${ticket.trainNumber})`,
      date: ticket.travelDate,
      from: ticket.fromStationNameEn,
      to: ticket.toStationNameEn,
      coach: ticket.coachCode,
      seats: ticket.seats,
      qrPayload: qrText,
      disclaimer: DESIGN_TOKENS.disclaimer.en,
    };
    const blob = new Blob([JSON.stringify(passData, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `RailBD_WalletPass_${pnr}.json`;
    a.click();
  };

  const handleShare = async () => {
    const shareText = `Rail Ticket Bangladesh (Open-Source Demo) | PNR: ${pnr}`;
    if (navigator.share) {
      await navigator.share({ title: shareText, url: window.location.href }).catch(() => {});
    } else {
      await navigator.clipboard?.writeText(window.location.href).catch(() => {});
      setShareNote(lang === 'bn' ? 'লিঙ্ক কপি করা হয়েছে!' : 'Ticket link copied!');
      setTimeout(() => setShareNote(''), 2500);
    }
  };

  if (!ticket) {
    return (
      <div className="max-w-xl mx-auto px-4 py-12 text-center space-y-4">
        <img src="/media/illustrations/empty-tickets.svg" alt="" className="h-28 mx-auto" />
        <h1 className="text-xl font-bold text-gray-900">
          {lang === 'bn' ? 'টিকিট পাওয়া যায়নি' : 'Ticket Not Found'}
        </h1>
        <Link to="/dashboard" className="inline-block px-5 py-2.5 bg-[#006A4E] text-white font-bold rounded-lg">
          {t('nav_tickets')}
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-[820px] mx-auto px-4 lg:px-8 py-6 space-y-6">
      <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-2.5 text-center text-sm font-bold text-amber-900">
        {DESIGN_TOKENS.disclaimer.combined}
      </div>

      <div className="bg-white border border-gray-200 rounded-2xl overflow-hidden shadow-md">
        <div className="bg-[#006A4E] text-white px-6 py-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-xs uppercase tracking-wider opacity-85">{t('confirmed_title')}</div>
            <h1 className="text-2xl font-bold mt-1">
              {t('pnr_label')}: {ticket.pnr}
            </h1>
          </div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white text-[#006A4E] font-bold text-sm">
            <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
            <span>{ticket.status}</span>
          </span>
        </div>

        <div className="p-6 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
          <div className="md:col-span-7 space-y-4">
            <div>
              <div className="text-xs text-gray-500">{lang === 'bn' ? 'ট্রেন' : 'Train'}</div>
              <div className="text-lg font-bold text-gray-900">
                {lang === 'bn'
                  ? `${ticket.trainNameBn} (${formatNum(ticket.trainNumber)})`
                  : `${ticket.trainNameEn} (${ticket.trainNumber})`}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <div className="text-xs text-gray-500">{t('from_station')}</div>
                <div className="font-bold text-gray-900">
                  {lang === 'bn' ? ticket.fromStationNameBn : ticket.fromStationNameEn}
                </div>
              </div>
              <div>
                <div className="text-xs text-gray-500">{t('to_station')}</div>
                <div className="font-bold text-gray-900">
                  {lang === 'bn' ? ticket.toStationNameBn : ticket.toStationNameEn}
                </div>
              </div>
              <div>
                <div className="text-xs text-gray-500">{t('travel_date')}</div>
                <div className="font-bold text-gray-900">{formatNum(ticket.travelDate)}</div>
              </div>
              <div>
                <div className="text-xs text-gray-500">{lang === 'bn' ? 'কোচ ও আসন' : 'Coach & Seats'}</div>
                <div className="font-bold text-[#006A4E]">
                  {ticket.coachCode} — {ticket.seats?.join(', ')}
                </div>
              </div>
            </div>

            <div className="border-t border-gray-100 pt-3">
              <div className="text-xs font-bold text-gray-500 mb-2">
                {lang === 'bn' ? 'যাত্রী তালিকা' : 'Passengers'}
              </div>
              <ul className="space-y-1 text-sm">
                {(ticket.passengers || []).map((p: any, idx: number) => (
                  <li key={idx} className="flex justify-between text-gray-800">
                    <span>
                      {p.name} ({p.seatNumber})
                    </span>
                    <span className="text-gray-500">ID: ••••{p.nidLast4}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="border-t border-gray-100 pt-3 flex justify-between items-center">
              <span className="text-sm text-gray-600">{t('total_payable')}</span>
              <span className="text-xl font-bold text-[#006A4E]">{formatBdt(ticket.totalFare)}</span>
            </div>
          </div>

          <div className="md:col-span-5 flex flex-col items-center text-center bg-slate-50 border border-gray-200 rounded-xl p-4 space-y-2">
            {qrDataUrl ? (
              <img src={qrDataUrl} alt={`QR Code for ${ticket.pnr}`} className="w-44 h-44 bg-white p-2 rounded-lg border border-gray-200" />
            ) : (
              <div className="w-44 h-44 bg-gray-100 animate-pulse rounded-lg" />
            )}
            <p className="text-xs text-gray-600">{t('qr_refresh_notice')}</p>
            <button
              type="button"
              onClick={loadTicket}
              className="inline-flex items-center gap-1 text-xs font-bold text-[#006A4E] hover:underline"
            >
              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t('btn_view_qr')}</span>
            </button>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="bg-slate-50 border-t border-gray-200 px-6 py-4 flex flex-wrap gap-3">
          <a
            href={apiClient.getPdfUrl(ticket.pnr)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#006A4E] hover:bg-[#00523C] text-white font-bold rounded-lg text-sm"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>{t('btn_download_ticket')}</span>
          </a>

          <button
            type="button"
            onClick={handleWalletPass}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-white border border-gray-300 hover:bg-gray-50 text-gray-800 font-bold rounded-lg text-sm"
          >
            <Wallet className="w-4 h-4 text-[#006A4E]" aria-hidden="true" />
            <span>{lang === 'bn' ? 'ওয়ালেট পাস' : 'Add to Wallet Pass'}</span>
          </button>

          <button
            type="button"
            onClick={handleShare}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-white border border-gray-300 hover:bg-gray-50 text-gray-800 font-bold rounded-lg text-sm"
          >
            <Share2 className="w-4 h-4 text-[#006A4E]" aria-hidden="true" />
            <span>{lang === 'bn' ? 'শেয়ার করুন' : 'Share'}</span>
          </button>

          <Link
            to="/inbox"
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-white border border-gray-300 hover:bg-gray-50 text-gray-800 font-bold rounded-lg text-sm ml-auto"
          >
            <Mail className="w-4 h-4 text-[#006A4E]" aria-hidden="true" />
            <span>{t('nav_inbox')}</span>
          </Link>
        </div>
        {shareNote && <div className="px-6 py-2 bg-emerald-50 text-emerald-800 text-xs font-bold">{shareNote}</div>}
      </div>
    </div>
  );
};
