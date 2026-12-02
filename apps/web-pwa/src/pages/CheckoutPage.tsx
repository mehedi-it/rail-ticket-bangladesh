import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useI18n } from '../i18n';
import { apiClient, DemoPaymentMethod } from '../api';
import { DESIGN_TOKENS } from '@rail-bd/core-rules';
import { Clock, CheckCircle2, AlertTriangle, ChevronDown, ChevronUp, CreditCard, Smartphone, Lock } from 'lucide-react';

const PAYMENT_OPTIONS: Array<{
  id: DemoPaymentMethod;
  label: string;
  accent: string;
  icon: string;
  isCard?: boolean;
}> = [
  { id: 'BKASH', label: 'bKash (Demo)', accent: '#E2136E', icon: '/media/payments/bkash.svg' },
  { id: 'NAGAD', label: 'Nagad (Demo)', accent: '#ED1C24', icon: '/media/payments/nagad.svg' },
  { id: 'ROCKET', label: 'Rocket (Demo)', accent: '#8C3494', icon: '/media/payments/rocket.svg' },
  { id: 'UPAY', label: 'Upay (Demo)', accent: '#F59E0B', icon: '/media/payments/upay.svg' },
  { id: 'CARD', label: 'Debit / Credit Card (Demo)', accent: '#1D4ED8', icon: '/media/payments/visa.svg', isCard: true },
  { id: 'SSLCOMMERZ', label: 'SSLCommerz (Demo)', accent: '#006A4E', icon: '/media/payments/mastercard.svg', isCard: true },
];

export const CheckoutPage: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { lang, t, formatNum, formatBdt } = useI18n();

  const state = (location.state as any) || {};
  const pnr: string = state.pnr || 'BDDEMO';
  const holdExpiresAt: number = state.holdExpiresAt || Date.now() + 5 * 60 * 1000;
  const selectedSeats: string[] = state.selectedSeats || ['GA-6'];
  const passengers = state.passengers || [];
  const train = state.train || {
    trainNumber: '788',
    nameEn: 'Sonar Bangla Express',
    nameBn: 'সোনার বাংলা এক্সপ্রেস',
    travelDate: new Date(Date.now() + 86400000).toISOString().split('T')[0],
  };
  const fareSummary = state.fareSummary || {
    baseFare: 405 * selectedSeats.length,
    vat: 0,
    bedding: 0,
    total: 405 * selectedSeats.length,
  };

  const [selectedMethod, setSelectedMethod] = useState<DemoPaymentMethod>('BKASH');
  const [step, setStep] = useState<'REVIEW' | 'GATEWAY' | 'PROCESSING' | 'SUCCESS'>('REVIEW');
  const [gatewayTxnId, setGatewayTxnId] = useState('');
  const [inputNumber, setInputNumber] = useState('01712345678');
  const [inputPin, setInputPin] = useState('1234');
  const [showDemoControls, setShowDemoControls] = useState(false);
  const [errorAlert, setErrorAlert] = useState('');
  const [refundResult, setRefundResult] = useState<any>(null);
  const [secondsLeft, setSecondsLeft] = useState(Math.max(0, Math.floor((holdExpiresAt - Date.now()) / 1000)));

  useEffect(() => {
    const timer = setInterval(() => {
      setSecondsLeft(Math.max(0, Math.floor((holdExpiresAt - Date.now()) / 1000)));
    }, 1000);
    return () => clearInterval(timer);
  }, [holdExpiresAt]);

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;

  const currentMethodMeta = PAYMENT_OPTIONS.find((m) => m.id === selectedMethod)!;

  const handleOpenDemoGateway = async () => {
    setErrorAlert('');
    try {
      const initRes = await apiClient.initiatePayment(pnr, selectedMethod);
      setGatewayTxnId(initRes.gatewayTxnId);
      setStep('GATEWAY');
    } catch (err: any) {
      setErrorAlert(err.message || 'Could not initiate payment');
    }
  };

  const handleGatewayOutcome = async (outcome: 'SUCCESS' | 'FAIL' | 'CANCEL' | 'LATE_RACE_LOSS') => {
    setStep('PROCESSING');
    setErrorAlert('');

    // Realistic ~1.5s gateway simulation
    await new Promise((r) => setTimeout(r, 1400));

    try {
      const res = await apiClient.submitPaymentIpn(gatewayTxnId, pnr, outcome);

      if (outcome === 'FAIL' || outcome === 'CANCEL') {
        setStep('REVIEW');
        setErrorAlert(
          outcome === 'FAIL'
            ? lang === 'bn'
              ? 'ডেমো পেমেন্ট ব্যর্থ হয়েছে। আপনার আসন সংরক্ষণ এখনও বৈধ আছে—আবার চেষ্টা করুন।'
              : 'Demo payment failed. Your seat hold is still valid—please try again.'
            : lang === 'bn'
            ? 'পেমেন্ট বাতিল করা হয়েছে। আসন সংরক্ষণ এখনও সক্রিয় আছে।'
            : 'Payment cancelled. Your seat hold is still active.'
        );
        return;
      }

      if (res.status === 'REFUNDED') {
        setRefundResult(res.refundResult);
        setStep('REVIEW');
        setErrorAlert(
          lang === 'bn'
            ? `দেরিতে পেমেন্টের কারণে আসন অন্য যাত্রী পেয়েছে। সম্পূর্ণ ${formatBdt(fareSummary.total)} আপনার ডেমো ওয়ালেটে স্বয়ংক্রিয়ভাবে রিফান্ড হয়েছে (${res.refundResult?.refundTrxId})।`
            : `Seat was released before late payment settled. Full ${formatBdt(fareSummary.total)} auto-refunded to Demo Wallet (${res.refundResult?.refundTrxId}).`
        );
        return;
      }

      setStep('SUCCESS');
      setTimeout(() => {
        navigate(`/ticket/${pnr}`, { state: { ticket: res.ticket } });
      }, 1100);
    } catch (err: any) {
      setStep('REVIEW');
      setErrorAlert(err.message || 'Payment verification error');
    }
  };

  return (
    <div className="max-w-[960px] mx-auto px-4 lg:px-8 py-6 space-y-6">
      {/* Persistent Demo Disclaimer */}
      <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 text-center text-sm font-bold text-amber-900">
        {DESIGN_TOKENS.disclaimer.combined}
      </div>

      {step === 'REVIEW' && (
        <>
          <div className="bg-white border border-gray-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4 shadow-sm">
            <div>
              <h1 className="text-xl font-bold text-[#006A4E]">{t('payment_title')}</h1>
              <p className="text-sm text-gray-600 mt-1">
                {lang === 'bn' ? train.nameBn : train.nameEn} • PNR: <strong>{pnr}</strong> •{' '}
                {selectedSeats.join(', ')}
              </p>
            </div>
            <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-amber-50 border border-amber-200 rounded-lg text-sm font-bold text-amber-800">
              <Clock className="w-4 h-4" aria-hidden="true" />
              <span>
                {formatNum(String(mins).padStart(2, '0'))}:{formatNum(String(secs).padStart(2, '0'))}
              </span>
            </div>
          </div>

          {errorAlert && (
            <div role="alert" className="bg-red-50 border border-red-200 rounded-xl p-4 flex items-start gap-3 text-red-900">
              <AlertTriangle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
              <div className="text-sm font-semibold">
                <p>{errorAlert}</p>
                {refundResult && (
                  <button
                    type="button"
                    onClick={() => navigate('/refund')}
                    className="mt-2 underline text-[#006A4E] font-bold"
                  >
                    {lang === 'bn' ? 'ডেমো ওয়ালেট ও রিফান্ড লেজার দেখুন' : 'View Demo Wallet & Refund Ledger'}
                  </button>
                )}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Fare Summary */}
            <div className="lg:col-span-5 bg-white border border-gray-200 rounded-xl p-5 shadow-sm space-y-3">
              <h2 className="text-lg font-bold text-gray-900 border-b border-gray-100 pb-3">
                {t('fare_breakdown')}
              </h2>
              <div className="flex justify-between text-sm text-gray-700">
                <span>{t('base_fare')}</span>
                <span className="font-semibold">{formatBdt(fareSummary.baseFare)}</span>
              </div>
              <div className="flex justify-between text-sm text-gray-700">
                <span>{t('vat')}</span>
                <span className="font-semibold">{formatBdt(fareSummary.vat)}</span>
              </div>
              {fareSummary.bedding > 0 && (
                <div className="flex justify-between text-sm text-gray-700">
                  <span>{t('bedding_charge')}</span>
                  <span className="font-semibold">{formatBdt(fareSummary.bedding)}</span>
                </div>
              )}
              <div className="flex justify-between text-sm text-gray-700">
                <span>{t('service_fee')}</span>
                <span className="font-semibold text-emerald-700">{formatBdt(0)}</span>
              </div>
              <div className="border-t border-gray-200 pt-3 flex justify-between text-lg font-bold text-[#006A4E]">
                <span>{t('total_payable')}</span>
                <span>{formatBdt(fareSummary.total)}</span>
              </div>
              <div className="text-xs text-gray-500 pt-2">
                {lang === 'bn'
                  ? `যাত্রী সংখ্যা: ${formatNum(passengers.length || selectedSeats.length)} জন`
                  : `Passengers: ${passengers.length || selectedSeats.length}`}
              </div>
            </div>

            {/* Method Selector */}
            <div className="lg:col-span-7 bg-white border border-gray-200 rounded-xl p-5 shadow-sm space-y-5">
              <h2 className="text-lg font-bold text-gray-900 border-b border-gray-100 pb-3">
                {lang === 'bn' ? 'ডেমো পেমেন্ট মাধ্যম নির্বাচন করুন' : 'Select Demo Payment Method'}
              </h2>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {PAYMENT_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setSelectedMethod(opt.id)}
                    className={`p-3 rounded-xl border-2 flex flex-col items-center gap-2 transition-all focus:outline-none focus:ring-2 focus:ring-[#006A4E] ${
                      selectedMethod === opt.id
                        ? 'border-[#006A4E] bg-[#ECFDF5]'
                        : 'border-gray-200 bg-white hover:border-gray-300'
                    }`}
                  >
                    <img src={opt.icon} alt={opt.label} className="h-8 w-auto object-contain" />
                    <span className="text-xs font-bold text-gray-800 text-center">{opt.label}</span>
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={handleOpenDemoGateway}
                className="w-full py-3.5 bg-[#006A4E] hover:bg-[#00523C] text-white font-bold rounded-xl text-base transition-colors"
              >
                {t('btn_pay_now')} ({formatBdt(fareSummary.total)})
              </button>
            </div>
          </div>
        </>
      )}

      {/* Branded Original Demo Payment Page */}
      {(step === 'GATEWAY' || step === 'PROCESSING' || step === 'SUCCESS') && (
        <div className="max-w-md mx-auto bg-white border border-gray-200 rounded-2xl overflow-hidden shadow-xl">
          {/* Original Branded Header */}
          <div
            style={{ backgroundColor: currentMethodMeta.accent }}
            className="px-6 py-5 text-white flex items-center justify-between"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-white/95 p-1 flex items-center justify-center">
                <img src={currentMethodMeta.icon} alt="" className="w-full h-full object-contain" />
              </div>
              <div>
                <div className="font-bold text-lg">{currentMethodMeta.label}</div>
                <div className="text-xs opacity-90">PNR: {pnr}</div>
              </div>
            </div>
            <div className="text-right">
              <div className="text-xs opacity-80">{lang === 'bn' ? 'পরিমাণ' : 'Amount'}</div>
              <div className="text-xl font-bold">{formatBdt(fareSummary.total)}</div>
            </div>
          </div>

          <div className="bg-amber-100 text-amber-950 text-center py-1.5 text-xs font-bold border-b border-amber-200">
            {t('demo_no_charge')}
          </div>

          {step === 'GATEWAY' && (
            <div className="p-6 space-y-4">
              <div>
                <label className="text-sm font-bold text-gray-700 flex items-center gap-1.5 mb-1">
                  {currentMethodMeta.isCard ? <CreditCard className="w-4 h-4" /> : <Smartphone className="w-4 h-4" />}
                  <span>
                    {currentMethodMeta.isCard
                      ? lang === 'bn'
                        ? 'ডেমো কার্ড নম্বর (যেকোনো সংখ্যা)'
                        : 'Demo Card Number (Any digits)'
                      : lang === 'bn'
                      ? 'ডেমো মোবাইল নম্বর (যেকোনো নম্বর)'
                      : 'Demo Wallet Mobile Number (Any number)'}
                  </span>
                </label>
                <input
                  type="text"
                  value={inputNumber}
                  onChange={(e) => setInputNumber(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-gray-300 rounded-lg text-base"
                />
              </div>

              <div>
                <label className="text-sm font-bold text-gray-700 flex items-center gap-1.5 mb-1">
                  <Lock className="w-4 h-4" />
                  <span>
                    {currentMethodMeta.isCard
                      ? lang === 'bn'
                        ? 'ডেমো পিন / ওটিপি'
                        : 'Demo PIN / OTP'
                      : lang === 'bn'
                      ? 'ডেমো পিন (যেকোনো সংখ্যা)'
                      : 'Demo Wallet PIN (Any digits)'}
                  </span>
                </label>
                <input
                  type="password"
                  value={inputPin}
                  onChange={(e) => setInputPin(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-gray-300 rounded-lg text-base"
                />
              </div>

              <button
                type="button"
                onClick={() => handleGatewayOutcome('SUCCESS')}
                style={{ backgroundColor: currentMethodMeta.accent }}
                className="w-full py-3 text-white font-bold rounded-xl text-base hover:opacity-95 transition-opacity"
              >
                {lang === 'bn' ? 'নিশ্চিত ও পরিশোধ করুন' : 'Confirm & Pay'}
              </button>

              {/* Collapsed Demo Controls (C3) */}
              <div className="pt-2 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setShowDemoControls((v) => !v)}
                  className="w-full flex items-center justify-between text-xs font-bold text-gray-500 hover:text-gray-800 py-1"
                >
                  <span>{lang === 'bn' ? 'ডেমো টেস্ট কন্ট্রোল (ঐচ্ছিক)' : 'Demo Test Controls (Optional)'}</span>
                  {showDemoControls ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </button>
                {showDemoControls && (
                  <div className="mt-2 space-y-2 bg-slate-50 p-3 rounded-lg border border-gray-200">
                    <button
                      type="button"
                      onClick={() => handleGatewayOutcome('FAIL')}
                      className="w-full py-1.5 px-3 bg-white border border-red-200 text-red-700 rounded text-xs font-bold hover:bg-red-50"
                    >
                      {lang === 'bn' ? 'ব্যর্থতা সিমুলেট করুন (Simulate failure)' : 'Simulate failure'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleGatewayOutcome('CANCEL')}
                      className="w-full py-1.5 px-3 bg-white border border-gray-300 text-gray-700 rounded text-xs font-bold hover:bg-gray-100"
                    >
                      {lang === 'bn' ? 'বাতিল সিমুলেট করুন (Simulate cancel)' : 'Simulate cancel'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleGatewayOutcome('LATE_RACE_LOSS')}
                      className="w-full py-1.5 px-3 bg-white border border-amber-300 text-amber-800 rounded text-xs font-bold hover:bg-amber-50"
                    >
                      {lang === 'bn'
                        ? 'দেরিতে পেমেন্ট সিমুলেট করুন (স্বয়ংক্রিয় রিফান্ড)'
                        : 'Simulate late payment (seat lost → auto-refund)'}
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {step === 'PROCESSING' && (
            <div className="p-10 text-center space-y-4">
              <div className="w-12 h-12 border-4 border-gray-200 border-t-[#006A4E] rounded-full animate-spin mx-auto" />
              <p className="font-bold text-gray-800">{t('processing_msg')}...</p>
              <p className="text-xs text-gray-500">TrxID: {gatewayTxnId}</p>
            </div>
          )}

          {step === 'SUCCESS' && (
            <div className="p-10 text-center space-y-3">
              <CheckCircle2 className="w-14 h-14 text-emerald-600 mx-auto" />
              <h3 className="text-xl font-bold text-emerald-800">
                {lang === 'bn' ? 'ডেমো পেমেন্ট সফল হয়েছে!' : 'Demo Payment Approved!'}
              </h3>
              <p className="text-sm text-gray-600">TrxID: {gatewayTxnId}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
