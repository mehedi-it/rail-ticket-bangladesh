import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useI18n } from '../i18n';
import { apiClient } from '../api';
import { ALL_STATIONS } from '@rail-bd/db-schema';
import { CLASS_GUIDE } from '@rail-bd/core-rules';
import { SearchableSelect, SelectOption } from '../components/SearchableSelect';
import { ArrowLeftRight, Calendar, ArrowRight, Eye, X, PhoneCall, MapPin } from 'lucide-react';

export const HomePage: React.FC = () => {
  const { lang, t, formatNum, formatBdt } = useI18n();
  const navigate = useNavigate();

  const [stations, setStations] = useState(ALL_STATIONS);
  const [previewClass, setPreviewClass] = useState<(typeof CLASS_GUIDE)[number] | null>(null);

  const today = new Date();
  const minDateStr = today.toISOString().split('T')[0];
  const maxDate = new Date(today);
  maxDate.setDate(maxDate.getDate() + 10);
  const maxDateStr = maxDate.toISOString().split('T')[0];

  const defaultTomorrow = new Date(today);
  defaultTomorrow.setDate(defaultTomorrow.getDate() + 1);
  const defaultDateStr = defaultTomorrow.toISOString().split('T')[0];

  const savedSearch = (() => {
    try {
      return JSON.parse(localStorage.getItem('rail_bd_last_search') || 'null');
    } catch {
      return null;
    }
  })();

  const [fromStation, setFromStation] = useState<string>(savedSearch?.from || 'dhaka-kamalapur');
  const [toStation, setToStation] = useState<string>(savedSearch?.to || 'chattogram');
  const [travelDate, setTravelDate] = useState<string>(() => {
    if (savedSearch?.date && savedSearch.date >= minDateStr && savedSearch.date <= maxDateStr) {
      return savedSearch.date;
    }
    return defaultDateStr;
  });
  const [coachClass, setCoachClass] = useState<string>(savedSearch?.coachClass || 'ALL');
  const [dateError, setDateError] = useState<string>('');

  useEffect(() => {
    apiClient.getStations().then((data) => {
      if (Array.isArray(data) && data.length > 0) setStations(data);
    });
  }, []);

  const stationOptions: SelectOption[] = stations.map((s) => ({
    value: s.id,
    labelBn: s.nameBn,
    labelEn: s.nameEn,
  }));

  const classOptions: SelectOption[] = [
    { value: 'ALL', labelBn: 'সকল শ্রেণি', labelEn: 'All Classes' },
    ...CLASS_GUIDE.map((c) => ({
      value: c.code,
      labelBn: c.nameBn,
      labelEn: c.nameEn,
    })),
  ];

  const handleSwap = () => {
    setFromStation(toStation);
    setToStation(fromStation);
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (travelDate < minDateStr || travelDate > maxDateStr) {
      setDateError(
        lang === 'bn'
          ? 'আজ থেকে সর্বোচ্চ ১০ দিন অগ্রিম তারিখ নির্বাচন করুন।'
          : 'Please select a journey date between today and 10 days ahead.'
      );
      return;
    }
    setDateError('');
    localStorage.setItem(
      'rail_bd_last_search',
      JSON.stringify({ from: fromStation, to: toStation, date: travelDate, coachClass })
    );
    navigate(
      `/search?from=${encodeURIComponent(fromStation)}&to=${encodeURIComponent(toStation)}&date=${encodeURIComponent(travelDate)}&coachClass=${encodeURIComponent(coachClass)}`
    );
  };

  const isFormReady = Boolean(fromStation && toStation && travelDate && fromStation !== toStation);

  const instructions =
    lang === 'bn'
      ? [
          'যাত্রার তারিখসহ সর্বোচ্চ ১০ দিন আগে পর্যন্ত অনলাইনে টিকিট ক্রয় করা যায়।',
          'মোবাইল ব্যাংকিং (bKash, Nagad, Rocket, Upay) অথবা ডেমো কার্ড (Visa, Mastercard, Amex, DBBL Nexus) ব্যবহার করে টিকিটের মূল্য পরিশোধ করা যায়।',
          'পেমেন্ট ব্যর্থ হলে বা আসন বুকিং অসম্পূর্ণ থাকলে স্বয়ংক্রিয়ভাবে সম্পূর্ণ অর্থ আপনার ডেমো ওয়ালেটে ফেরত দেওয়া হবে।',
          'ক্রয়ের পর "আমার টিকিট" বা "টিকিট যাচাই" থেকে পিডিএফ বোর্ডিং পাস এবং কিউআর কোড ডাউনলোড করা যাবে।',
          'এসি ও প্রথম শ্রেণির আসনে ১৫% ভ্যাট এবং রাত্রিকালীন বার্থে ৳৫০ বেডিং চার্জ প্রযোজ্য।',
          'একটি অ্যাকাউন্ট থেকে একসাথে সর্বোচ্চ ৪টি আসন ক্রয় করা যাবে।',
        ]
      : [
          'Tickets can be bought online up to ten days in advance.',
          'You can pay using demo Mobile Financial Services (bKash, Nagad, Rocket, Upay) or demo cards (Visa, Mastercard, Amex, DBBL Nexus).',
          'In case of payment failure or seat conflict, the full amount is automatically refunded to your Demo Wallet.',
          'Download your signed PDF boarding pass and rotating QR ticket anytime from My Tickets or Verify Ticket.',
          '15% VAT applies to AC & First Class seats; ৳50 bedding charge applies to AC_B and F_BERTH.',
          'A maximum of 4 seats can be purchased in a single booking.',
        ];

  const popularRoutes = [
    { from: 'dhaka-kamalapur', to: 'chattogram', labelBn: 'ঢাকা ➔ চট্টগ্রাম', labelEn: 'Dhaka ➔ Chattogram', fare: 405 },
    { from: 'dhaka-kamalapur', to: 'coxs-bazar', labelBn: 'ঢাকা ➔ কক্সবাজার', labelEn: "Dhaka ➔ Cox's Bazar", fare: 695 },
    { from: 'dhaka-kamalapur', to: 'sylhet', labelBn: 'ঢাকা ➔ সিলেট', labelEn: 'Dhaka ➔ Sylhet', fare: 375 },
    { from: 'dhaka-kamalapur', to: 'rajshahi', labelBn: 'ঢাকা ➔ রাজশাহী', labelEn: 'Dhaka ➔ Rajshahi', fare: 410 },
  ];

  const paymentBadges = [
    { src: '/media/payments/bkash.svg', alt: 'bKash' },
    { src: '/media/payments/nagad.svg', alt: 'Nagad' },
    { src: '/media/payments/rocket.svg', alt: 'Rocket' },
    { src: '/media/payments/upay.svg', alt: 'Upay' },
    { src: '/media/payments/visa.svg', alt: 'Visa' },
    { src: '/media/payments/mastercard.svg', alt: 'Mastercard' },
    { src: '/media/payments/amex.svg', alt: 'Amex' },
    { src: '/media/payments/nexus.svg', alt: 'DBBL Nexus' },
  ];

  return (
    <div className="bg-white">
      {/* Section 1: Notice Ticker Strip */}
      <div className="bg-amber-50 border-b border-amber-200 py-2 overflow-hidden">
        <div className="max-w-[1200px] mx-auto px-4 flex items-center gap-3">
          <span className="shrink-0 bg-[#D97706] text-white text-xs font-bold px-2.5 py-0.5 rounded">
            {lang === 'bn' ? 'বিজ্ঞপ্তি' : 'NOTICE'}
          </span>
          <div className="overflow-hidden whitespace-nowrap flex-1">
            <p className="animate-marquee text-sm font-medium text-amber-950">
              {t('notice_ticker')} &nbsp;&nbsp;&bull;&nbsp;&nbsp; {t('notice_ticker')}
            </p>
          </div>
        </div>
      </div>

      {/* Section 2: 2-Column Hero (Search Card Left + Original SVG Banner Right) */}
      <section className="max-w-[1200px] mx-auto px-4 lg:px-8 py-8 md:py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* Left: Search Form Card */}
          <div className="lg:col-span-5 bg-white border border-gray-200 rounded-xl p-6 shadow-sm flex flex-col justify-between">
            <form onSubmit={handleSearch} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 relative">
                <SearchableSelect
                  id="search-from"
                  label={t('from_station')}
                  placeholder={t('from_placeholder')}
                  options={stationOptions}
                  value={fromStation}
                  onChange={setFromStation}
                  lang={lang}
                />

                <div className="relative">
                  <SearchableSelect
                    id="search-to"
                    label={t('to_station')}
                    placeholder={t('to_placeholder')}
                    options={stationOptions}
                    value={toStation}
                    onChange={setToStation}
                    lang={lang}
                  />
                  <button
                    type="button"
                    onClick={handleSwap}
                    title={t('swap_stations')}
                    aria-label={t('swap_stations')}
                    className="hidden sm:flex items-center justify-center w-7 h-7 rounded-full bg-white border border-gray-300 text-[#006A4E] hover:bg-[#ECFDF5] shadow-sm absolute -left-5 top-8 z-10 focus:outline-none focus:ring-2 focus:ring-[#006A4E]"
                  >
                    <ArrowLeftRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div className="sm:hidden flex justify-end">
                <button
                  type="button"
                  onClick={handleSwap}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#006A4E] hover:underline"
                >
                  <ArrowLeftRight className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t('swap_stations')}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="journey-date" className="block text-sm font-bold text-gray-800 mb-1.5">
                    {t('travel_date')}
                  </label>
                  <div className="relative">
                    <input
                      id="journey-date"
                      type="date"
                      min={minDateStr}
                      max={maxDateStr}
                      value={travelDate}
                      onChange={(e) => {
                        setTravelDate(e.target.value);
                        setDateError('');
                      }}
                      className="w-full px-3.5 py-2.5 bg-white border border-gray-300 rounded-md text-base text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#006A4E]"
                      required
                    />
                    <Calendar className="w-4 h-4 text-[#006A4E] pointer-events-none absolute right-3 top-3 hidden" aria-hidden="true" />
                  </div>
                </div>

                <SearchableSelect
                  id="search-class"
                  label={t('class_choice')}
                  placeholder={t('choose_class_placeholder')}
                  options={classOptions}
                  value={coachClass}
                  onChange={setCoachClass}
                  lang={lang}
                />
              </div>

              {dateError && (
                <p role="alert" className="text-sm text-red-600 font-medium">
                  {dateError}
                </p>
              )}

              {fromStation === toStation && (
                <p role="alert" className="text-sm text-amber-700 font-medium">
                  {lang === 'bn'
                    ? 'প্রারম্ভিক ও গন্তব্য স্টেশন ভিন্ন হতে হবে।'
                    : 'Origin and destination stations must be different.'}
                </p>
              )}

              <button
                type="submit"
                disabled={!isFormReady}
                className={`w-full py-3 rounded-md font-bold text-base uppercase tracking-wide text-white transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#006A4E] ${
                  isFormReady
                    ? 'bg-[#006A4E] hover:bg-[#00523C]'
                    : 'bg-[#8FB3A4] cursor-not-allowed'
                }`}
              >
                {t('search_trains_btn')}
              </button>
            </form>
          </div>

          {/* Right: Original Local SVG Hero Banner */}
          <div className="lg:col-span-7 relative rounded-2xl overflow-hidden border border-gray-200 bg-gradient-to-br from-[#E6F4F1] to-[#F0F9FF] min-h-[280px] flex flex-col justify-between">
            <img
              src="/media/trains/hero-train-landscape.svg"
              alt={t('hero_banner_title')}
              className="w-full h-full object-cover absolute inset-0"
            />
            <div className="relative z-10 p-6 md:p-8 flex flex-col items-end text-right ml-auto max-w-md">
              <h1 className="text-xl md:text-2xl font-bold text-gray-800 leading-snug bg-white/80 backdrop-blur-sm px-4 py-2 rounded-lg shadow-sm">
                {t('hero_banner_title')}
              </h1>
              <div className="mt-3 flex flex-wrap justify-end gap-1.5 bg-white/90 px-3 py-2 rounded-lg shadow-sm">
                {paymentBadges.slice(0, 6).map((b) => (
                  <img key={b.alt} src={b.src} alt={b.alt} className="h-5 w-auto object-contain" />
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 3: 3-Step Purchase Guide (Search • Select • Pay) */}
      <section className="border-t border-gray-100 py-10 md:py-12">
        <div className="max-w-[1200px] mx-auto px-4 lg:px-8 grid grid-cols-1 md:grid-cols-3 gap-8 text-center md:text-left">
          <div className="flex flex-col items-center md:items-start gap-3">
            <img src="/media/illustrations/step-search.svg" alt={t('step_search_title')} className="h-28 w-auto" />
            <h2 className="text-xl font-bold text-gray-900">{t('step_search_title')}</h2>
            <p className="text-base text-gray-600 leading-relaxed">{t('step_search_desc')}</p>
          </div>

          <div className="flex flex-col items-center md:items-start gap-3">
            <img src="/media/illustrations/step-select.svg" alt={t('step_select_title')} className="h-28 w-auto" />
            <h2 className="text-xl font-bold text-gray-900">{t('step_select_title')}</h2>
            <p className="text-base text-gray-600 leading-relaxed">{t('step_select_desc')}</p>
          </div>

          <div className="flex flex-col items-center md:items-start gap-3">
            <img src="/media/illustrations/step-pay.svg" alt={t('step_pay_title')} className="h-28 w-auto" />
            <h2 className="text-xl font-bold text-gray-900">{t('step_pay_title')}</h2>
            <p className="text-base text-gray-600 leading-relaxed">{t('step_pay_desc')}</p>
          </div>
        </div>
      </section>

      {/* Section 4: Instructions to Purchase Tickets + Seat Type Guide Table */}
      <section className="border-t border-gray-100 py-10 md:py-14">
        <div className="max-w-[1200px] mx-auto px-4 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Left: Counter SVG Illustration */}
          <div className="lg:col-span-5 flex flex-col items-center justify-center">
            <img
              src="/media/illustrations/counter-instructions.svg"
              alt={t('instructions_title')}
              className="w-full max-w-sm h-auto"
            />
            <div className="mt-6 w-full max-w-sm bg-[#ECFDF5] border border-[#006A4E]/20 rounded-xl p-4 flex items-center gap-3">
              <PhoneCall className="w-6 h-6 text-[#006A4E] shrink-0" aria-hidden="true" />
              <div className="text-sm">
                <div className="font-bold text-[#006A4E]">{t('helpline_label')}</div>
                <div className="text-gray-600">
                  {lang === 'bn' ? 'যেকোনো সহায়তায় ২৪/৭ ডেমো সাপোর্ট' : '24/7 Demo Support & Helpdesk'}
                </div>
              </div>
            </div>
          </div>

          {/* Right: Instructions Bullets + Seat Type Guide Table */}
          <div className="lg:col-span-7 space-y-6">
            <h2 className="text-2xl font-bold text-gray-900">{t('instructions_title')}</h2>

            <ul className="space-y-3.5">
              {instructions.map((text, idx) => (
                <li key={idx} className="flex items-start gap-3 text-base text-gray-700 leading-relaxed">
                  <span
                    aria-hidden="true"
                    className="mt-1 shrink-0 w-5 h-5 rounded-full bg-[#006A4E] text-white flex items-center justify-center"
                  >
                    <ArrowRight className="w-3 h-3" />
                  </span>
                  <span>{text}</span>
                </li>
              ))}
            </ul>

            <div className="pt-2">
              <h3 className="text-base font-bold text-gray-900 mb-3 flex items-center gap-2">
                <span aria-hidden="true" className="w-5 h-5 rounded-full bg-[#006A4E] text-white flex items-center justify-center">
                  <ArrowRight className="w-3 h-3" />
                </span>
                <span>{t('seat_guide_title')}</span>
              </h3>

              <div className="overflow-x-auto border border-gray-200 rounded-lg">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#006A4E] text-white text-sm font-bold">
                      <th className="py-3 px-4">{t('seat_type_col')}</th>
                      <th className="py-3 px-4">{t('seat_desc_col')}</th>
                      <th className="py-3 px-4 text-right">{lang === 'bn' ? 'প্রিভিউ' : 'Preview'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200 text-sm md:text-base">
                    {CLASS_GUIDE.map((cls, i) => (
                      <tr key={cls.code} className={i % 2 === 0 ? 'bg-white' : 'bg-slate-50'}>
                        <td className="py-2.5 px-4 font-semibold text-gray-900">
                          {lang === 'bn' ? cls.nameBn : cls.nameEn}
                        </td>
                        <td className="py-2.5 px-4 text-gray-600">
                          {lang === 'bn' ? cls.descBn : cls.descEn}
                        </td>
                        <td className="py-2.5 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => setPreviewClass(cls)}
                            className="inline-flex items-center gap-1 text-xs font-bold text-[#006A4E] hover:underline focus:outline-none focus:ring-2 focus:ring-[#006A4E] rounded px-1.5 py-0.5"
                          >
                            <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{lang === 'bn' ? 'দেখুন' : 'View'}</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 5: Popular Intercity Routes */}
      <section className="border-t border-gray-100 bg-slate-50 py-10">
        <div className="max-w-[1200px] mx-auto px-4 lg:px-8">
          <h2 className="text-xl font-bold text-gray-900 mb-5">{t('popular_routes')}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {popularRoutes.map((r) => (
              <button
                key={`${r.from}-${r.to}`}
                type="button"
                onClick={() => {
                  setFromStation(r.from);
                  setToStation(r.to);
                  navigate(
                    `/search?from=${encodeURIComponent(r.from)}&to=${encodeURIComponent(r.to)}&date=${encodeURIComponent(travelDate)}&coachClass=ALL`
                  );
                }}
                className="text-left bg-white border border-gray-200 rounded-xl p-4 hover:border-[#006A4E] hover:shadow-md transition-all focus:outline-none focus:ring-2 focus:ring-[#006A4E]"
              >
                <div className="flex items-center gap-2 text-[#006A4E] font-bold text-base">
                  <MapPin className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{lang === 'bn' ? r.labelBn : r.labelEn}</span>
                </div>
                <div className="mt-2 text-sm text-gray-600">
                  {lang === 'bn' ? 'শুরু ভাড়া:' : 'Starts from:'}{' '}
                  <span className="font-bold text-gray-900">{formatBdt(r.fare)}</span>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Section 6: Payment Partners Strip */}
      <section className="border-t border-gray-200 bg-white py-8">
        <div className="max-w-[1200px] mx-auto px-4 flex flex-wrap items-center justify-center gap-6 md:gap-8">
          {paymentBadges.map((badge) => (
            <img
              key={badge.alt}
              src={badge.src}
              alt={badge.alt}
              className="h-8 md:h-9 w-auto object-contain"
            />
          ))}
        </div>
      </section>

      {/* Class Preview Modal */}
      {previewClass && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="class-preview-title"
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
        >
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <h3 id="class-preview-title" className="text-lg font-bold text-[#006A4E]">
                {lang === 'bn' ? previewClass.nameBn : previewClass.nameEn}
              </h3>
              <button
                type="button"
                onClick={() => setPreviewClass(null)}
                aria-label="Close modal"
                className="p-1 rounded-lg text-gray-500 hover:bg-gray-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-base text-gray-700">
              {lang === 'bn' ? previewClass.descBn : previewClass.descEn}
            </p>
            <div className="bg-slate-50 rounded-lg p-3 text-sm space-y-1">
              <div className="flex justify-between">
                <span className="text-gray-600">{lang === 'bn' ? 'ভ্যাট:' : 'VAT:'}</span>
                <span className="font-bold">{formatNum(previewClass.vatPercent)}%</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">{lang === 'bn' ? 'বেডিং চার্জ:' : 'Bedding:'}</span>
                <span className="font-bold">{formatBdt(previewClass.beddingBdt)}</span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setCoachClass(previewClass.code);
                setPreviewClass(null);
              }}
              className="w-full py-2.5 bg-[#006A4E] text-white font-bold rounded-lg hover:bg-[#00523C]"
            >
              {lang === 'bn' ? 'এই ক্লাস নির্বাচন করুন' : 'Select This Class'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
