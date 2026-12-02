import React, { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useI18n } from '../i18n';
import { apiClient, TrainSearchResult } from '../api';
import { CLASS_GUIDE, ApiUnreachableError, ApiHttpError } from '@rail-bd/core-rules';
import { FriendlyError, ErrorKind } from '../components/FriendlyError';
import { Clock, Train, Filter, ArrowUpDown } from 'lucide-react';

export const SearchResultsPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { lang, formatNum, formatBdt } = useI18n();

  const from = searchParams.get('from') || 'dhaka-kamalapur';
  const to = searchParams.get('to') || 'chattogram';
  const defaultTomorrow = new Date(Date.now() + 86400000).toISOString().split('T')[0];
  const date = searchParams.get('date') || defaultTomorrow;
  const initialClass = searchParams.get('coachClass') || 'ALL';

  const [trains, setTrains] = useState<TrainSearchResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorState, setErrorState] = useState<{ kind: ErrorKind; messageBn: string; messageEn: string } | null>(null);

  const [classFilter, setClassFilter] = useState(initialClass);
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [timeFilter, setTimeFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState<'DEPARTURE' | 'DURATION' | 'FARE'>('DEPARTURE');

  const loadTrains = () => {
    setLoading(true);
    setErrorState(null);
    apiClient
      .searchTrains(from, to, date, categoryFilter, classFilter)
      .then((data) => {
        setTrains(data);
        setLoading(false);
      })
      .catch((err) => {
        if (err instanceof ApiUnreachableError) {
          setErrorState({
            kind: 'NETWORK',
            messageBn: 'সার্ভারে সংযোগ করা যাচ্ছে না। অনুগ্রহ করে সার্ভার চালু আছে কিনা নিশ্চিত করে পুনরায় চেষ্টা করুন।',
            messageEn: 'Cannot reach server. Please ensure the API service is running and try again.',
          });
        } else if (err instanceof ApiHttpError) {
          setErrorState({
            kind: 'VALIDATION',
            messageBn: err.messageBn,
            messageEn: err.messageEn,
          });
        } else {
          setErrorState({
            kind: 'UNKNOWN',
            messageBn: 'ট্রেন অনুসন্ধানে সমস্যা হয়েছে। পুনরায় চেষ্টা করুন।',
            messageEn: 'Unable to complete train search. Please try again.',
          });
        }
        setLoading(false);
      });
  };

  useEffect(() => {
    loadTrains();
  }, [from, to, date, categoryFilter, classFilter]);

  const filteredTrains = trains
    .filter((tr) => {
      if (timeFilter === 'ALL') return true;
      const hr = parseInt(tr.departureTime.split(':')[0], 10);
      if (timeFilter === 'MORNING') return hr >= 5 && hr < 12;
      if (timeFilter === 'AFTERNOON') return hr >= 12 && hr < 18;
      if (timeFilter === 'NIGHT') return hr >= 18 || hr < 5;
      return true;
    })
    .filter((tr) => tr.coachClasses.length > 0)
    .sort((a, b) => {
      if (sortBy === 'DEPARTURE') return a.departureTime.localeCompare(b.departureTime);
      if (sortBy === 'DURATION') return (a.durationMinutes || 300) - (b.durationMinutes || 300);
      const minA = Math.min(...a.coachClasses.map((c) => c.totalFare || c.fare));
      const minB = Math.min(...b.coachClasses.map((c) => c.totalFare || c.fare));
      return minA - minB;
    });

  const handleBookNow = (train: TrainSearchResult, cls: TrainSearchResult['coachClasses'][number]) => {
    const className = cls.className || cls.coachClass || 'S_CHAIR';
    const coachCode = className === 'SNIGDHA' ? 'CHA' : className === 'AC_B' ? 'KA' : 'GA';
    navigate('/book/seats', {
      state: {
        train,
        selectedClass: className,
        coachCode,
        baseFare: cls.baseFare || cls.fare,
        totalFarePerSeat: cls.totalFare || cls.fare,
      },
    });
  };

  return (
    <div className="max-w-[1200px] mx-auto px-4 lg:px-8 py-8 space-y-6">
      {/* Header Summary */}
      <div className="bg-white border border-gray-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4 shadow-sm">
        <div>
          <h1 className="text-xl md:text-2xl font-bold text-gray-900">
            {lang === 'bn' ? 'উপলব্ধ ট্রেনসমূহ' : 'Available Trains'}
          </h1>
          <p className="text-sm text-gray-600 mt-1">
            {trains[0]
              ? lang === 'bn'
                ? `${trains[0].fromStationNameBn || from} ➔ ${trains[0].toStationNameBn || to} • তারিখ: ${formatNum(date)}`
                : `${trains[0].fromStationNameEn || from} ➔ ${trains[0].toStationNameEn || to} • Date: ${date}`
              : `${from} ➔ ${to} • ${formatNum(date)}`}
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate('/')}
          className="px-4 py-2 border border-[#006A4E] text-[#006A4E] font-bold rounded-lg text-sm hover:bg-[#ECFDF5]"
        >
          {lang === 'bn' ? 'অনুসন্ধান পরিবর্তন করুন' : 'Modify Search'}
        </button>
      </div>

      {/* Filters & Sort Bar */}
      <div className="bg-slate-50 border border-gray-200 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div>
          <label className="text-xs font-bold text-gray-600 flex items-center gap-1 mb-1">
            <Filter className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{lang === 'bn' ? 'আসন শ্রেণি' : 'Seat Class'}</span>
          </label>
          <select
            value={classFilter}
            onChange={(e) => setClassFilter(e.target.value)}
            className="w-full px-3 py-2 bg-white border border-gray-300 rounded-lg text-sm font-medium"
          >
            <option value="ALL">{lang === 'bn' ? 'সকল শ্রেণি' : 'All Classes'}</option>
            {CLASS_GUIDE.map((c) => (
              <option key={c.code} value={c.code}>
                {lang === 'bn' ? c.nameBn : c.nameEn}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="text-xs font-bold text-gray-600 mb-1 block">
            {lang === 'bn' ? 'ট্রেনের ধরন' : 'Train Type'}
          </label>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="w-full px-3 py-2 bg-white border border-gray-300 rounded-lg text-sm font-medium"
          >
            <option value="ALL">{lang === 'bn' ? 'সকল ট্রেন' : 'All Categories'}</option>
            <option value="INTERCITY">{lang === 'bn' ? 'আন্তঃনগর (Intercity)' : 'Intercity'}</option>
            <option value="MAIL_EXPRESS">{lang === 'bn' ? 'মেইল / এক্সপ্রেস' : 'Mail / Express'}</option>
            <option value="COMMUTER">{lang === 'bn' ? 'কমিউটার' : 'Commuter'}</option>
            <option value="INTERNATIONAL">{lang === 'bn' ? 'আন্তর্জাতিক' : 'International'}</option>
          </select>
        </div>

        <div>
          <label className="text-xs font-bold text-gray-600 mb-1 block">
            {lang === 'bn' ? 'যাত্রার সময়' : 'Time of Day'}
          </label>
          <select
            value={timeFilter}
            onChange={(e) => setTimeFilter(e.target.value)}
            className="w-full px-3 py-2 bg-white border border-gray-300 rounded-lg text-sm font-medium"
          >
            <option value="ALL">{lang === 'bn' ? 'যেকোনো সময়' : 'Any Time'}</option>
            <option value="MORNING">{lang === 'bn' ? 'সকাল (০৫:০০ - ১২:০০)' : 'Morning (05:00 - 12:00)'}</option>
            <option value="AFTERNOON">{lang === 'bn' ? 'বিকাল (১২:০০ - ১৮:০০)' : 'Afternoon (12:00 - 18:00)'}</option>
            <option value="NIGHT">{lang === 'bn' ? 'রাত (১৮:০০ - ০৫:০০)' : 'Night (18:00 - 05:00)'}</option>
          </select>
        </div>

        <div>
          <label className="text-xs font-bold text-gray-600 flex items-center gap-1 mb-1">
            <ArrowUpDown className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{lang === 'bn' ? 'সাজান' : 'Sort By'}</span>
          </label>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
            className="w-full px-3 py-2 bg-white border border-gray-300 rounded-lg text-sm font-medium"
          >
            <option value="DEPARTURE">{lang === 'bn' ? 'ছাড়ার সময়' : 'Departure Time'}</option>
            <option value="DURATION">{lang === 'bn' ? 'ভ্রমণ সময়কাল' : 'Duration'}</option>
            <option value="FARE">{lang === 'bn' ? 'সর্বনিম্ন ভাড়া' : 'Lowest Fare'}</option>
          </select>
        </div>
      </div>

      {/* Loading Skeleton */}
      {loading && (
        <div className="space-y-4" aria-busy="true">
          {[1, 2, 3].map((n) => (
            <div key={n} className="bg-white border border-gray-200 rounded-xl p-6 animate-pulse space-y-4">
              <div className="h-6 bg-gray-200 rounded w-1/3" />
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="h-24 bg-gray-100 rounded-lg" />
                <div className="h-24 bg-gray-100 rounded-lg" />
                <div className="h-24 bg-gray-100 rounded-lg" />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Friendly Error State (Distinguishes Network vs Validation vs Empty) */}
      {!loading && errorState && (
        <FriendlyError
          kind={errorState.kind}
          messageBn={errorState.messageBn}
          messageEn={errorState.messageEn}
          lang={lang}
          onRetry={loadTrains}
        />
      )}

      {/* Empty State */}
      {!loading && !errorState && filteredTrains.length === 0 && (
        <div className="bg-white border border-gray-200 rounded-xl p-10 text-center space-y-4">
          <img src="/media/illustrations/empty-search.svg" alt="" className="h-32 mx-auto" />
          <h2 className="text-lg font-bold text-gray-900">
            {lang === 'bn' ? 'কোনো ট্রেন পাওয়া যায়নি' : 'No Trains Found'}
          </h2>
          <p className="text-sm text-gray-600 max-w-md mx-auto">
            {lang === 'bn'
              ? 'অনুগ্রহ করে ফিল্টার পরিবর্তন করুন অথবা অন্য শ্রেণি নির্বাচন করে পুনরায় চেষ্টা করুন।'
              : 'Please adjust your class, category, or time-of-day filters and try again.'}
          </p>
          <button
            type="button"
            onClick={() => {
              setClassFilter('ALL');
              setCategoryFilter('ALL');
              setTimeFilter('ALL');
            }}
            className="px-5 py-2.5 bg-[#006A4E] text-white font-bold rounded-lg text-sm"
          >
            {lang === 'bn' ? 'ফিল্টার রিসেট করুন' : 'Reset Filters'}
          </button>
        </div>
      )}

      {/* Train Results List */}
      {!loading && !errorState && filteredTrains.length > 0 && (
        <div className="space-y-5">
          {filteredTrains.map((train) => (
            <article
              key={train.trainId}
              className="bg-white border border-gray-200 rounded-xl p-5 md:p-6 shadow-sm hover:border-[#006A4E]/50 transition-colors"
            >
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-gray-100 pb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-[#ECFDF5] text-[#006A4E] flex items-center justify-center">
                    <Train className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-[#006A4E]">
                      {lang === 'bn'
                        ? `${train.nameBn} (${formatNum(train.trainNumber)})`
                        : `${train.nameEn} (${train.trainNumber})`}
                    </h2>
                    <div className="text-xs font-semibold text-gray-500 flex items-center gap-2">
                      <span>{train.category}</span>
                      <span>•</span>
                      <span>{train.gaugeType || 'MG'}</span>
                      <span>•</span>
                      <span>{lang === 'bn' ? `সাপ্তাহিক ছুটি: ${train.offDay || 'নেই'}` : `Off Day: ${train.offDay || 'None'}`}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-6 text-sm">
                  <div>
                    <div className="font-bold text-gray-900 text-base">{formatNum(train.departureTime)}</div>
                    <div className="text-xs text-gray-500">{lang === 'bn' ? train.fromStationNameBn : train.fromStationNameEn}</div>
                  </div>
                  <div className="flex items-center gap-1 text-gray-400 text-xs">
                    <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{formatNum(Math.floor((train.durationMinutes || 300) / 60))}h {formatNum((train.durationMinutes || 300) % 60)}m</span>
                  </div>
                  <div>
                    <div className="font-bold text-gray-900 text-base">{formatNum(train.arrivalTime)}</div>
                    <div className="text-xs text-gray-500">{lang === 'bn' ? train.toStationNameBn : train.toStationNameEn}</div>
                  </div>
                </div>
              </div>

              {/* Classes Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-4">
                {train.coachClasses.map((cls) => {
                  const classKey = cls.className || cls.coachClass || 'S_CHAIR';
                  const guide = CLASS_GUIDE.find((g) => g.code === classKey);
                  return (
                    <div
                      key={classKey}
                      className="border border-gray-200 rounded-xl p-4 bg-slate-50/70 flex flex-col justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-gray-900 text-base">
                            {guide ? (lang === 'bn' ? guide.nameBn : guide.nameEn) : classKey}
                          </span>
                        </div>
                        <div className="mt-1 text-lg font-bold text-[#006A4E]">
                          {formatBdt(cls.totalFare || cls.fare)}
                        </div>
                        <div className="text-xs text-gray-500">
                          {cls.vat > 0
                            ? lang === 'bn'
                              ? `ভ্যাট ৳${formatNum(cls.vat)} সহ`
                              : `Incl. VAT ৳${cls.vat}`
                            : lang === 'bn'
                            ? 'ভ্যাট প্রযোজ্য নয়'
                            : '0% VAT'}
                          {cls.beddingCharge ? (lang === 'bn' ? ` + বেডিং ৳${formatNum(cls.beddingCharge)}` : ` + Bedding ৳${cls.beddingCharge}`) : ''}
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t border-gray-200">
                        <div className="text-xs">
                          <span className="font-bold text-emerald-700">
                            {formatNum(cls.availableSeats)} {lang === 'bn' ? 'আসন খালি' : 'Available'}
                          </span>
                          {(cls.waitlistCount || 0) > 0 && (
                            <span className="block text-amber-700">
                              {lang === 'bn' ? `অপেক্ষমাণ: ${formatNum(cls.waitlistCount || 0)}` : `Waitlist: ${cls.waitlistCount}`}
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => handleBookNow(train, cls)}
                          className="px-3.5 py-2 bg-[#006A4E] hover:bg-[#00523C] text-white font-bold text-sm rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-[#006A4E]"
                        >
                          {lang === 'bn' ? 'বুক করুন' : 'Book Now'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
