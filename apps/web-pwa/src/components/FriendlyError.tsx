import React from 'react';
import { WifiOff, AlertCircle, RefreshCw } from 'lucide-react';

export type ErrorKind = 'NETWORK' | 'VALIDATION' | 'UNKNOWN';

interface FriendlyErrorProps {
  kind: ErrorKind;
  messageBn: string;
  messageEn: string;
  lang: 'bn' | 'en';
  onRetry?: () => void;
}

export const FriendlyError: React.FC<FriendlyErrorProps> = ({
  kind,
  messageBn,
  messageEn,
  lang,
  onRetry,
}) => {
  const isNetwork = kind === 'NETWORK';

  return (
    <div
      role="alert"
      className={`rounded-xl border p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 ${
        isNetwork
          ? 'bg-amber-50 border-amber-200 text-amber-950'
          : 'bg-red-50 border-red-200 text-red-950'
      }`}
    >
      <div className="flex items-start gap-3">
        {isNetwork ? (
          <WifiOff className="w-6 h-6 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
        ) : (
          <AlertCircle className="w-6 h-6 text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
        )}
        <div>
          <h2 className="font-bold text-base">
            {isNetwork
              ? lang === 'bn'
                ? 'সার্ভারে সংযোগ করা যাচ্ছে না'
                : 'Cannot reach server'
              : lang === 'bn'
              ? 'অনুসন্ধান সঠিক নয়'
              : 'Invalid Search Request'}
          </h2>
          <p className="text-sm mt-1 opacity-90">
            {lang === 'bn' ? messageBn : messageEn}
          </p>
        </div>
      </div>

      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#006A4E] hover:bg-[#00523C] text-white font-bold text-sm shrink-0 focus:outline-none focus:ring-2 focus:ring-[#006A4E]"
        >
          <RefreshCw className="w-4 h-4" aria-hidden="true" />
          <span>{lang === 'bn' ? 'পুনরায় চেষ্টা করুন' : 'Retry'}</span>
        </button>
      )}
    </div>
  );
};
