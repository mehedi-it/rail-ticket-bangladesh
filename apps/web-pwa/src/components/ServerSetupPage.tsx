import React, { useState } from 'react';
import { useI18n } from '../i18n';
import {
  saveApiUrl,
  getStoredApiUrl,
  isNativeApp,
  getDefaultApiBaseUrl,
} from '@rail-bd/core-rules';

interface ServerSetupPageProps {
  onComplete: () => void;
}

export const ServerSetupPage: React.FC<ServerSetupPageProps> = ({ onComplete }) => {
  const { t } = useI18n();
  const [url, setUrl] = useState(getStoredApiUrl() || getDefaultApiBaseUrl());
  const [status, setStatus] = useState<'idle' | 'checking' | 'ok' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState<string>('');

  const isNative = isNativeApp();

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = url.trim().replace(/\/+$/, '');
    if (!/^https?:\/\/.+/i.test(trimmed)) {
      setErrorMsg('Enter a valid http(s) URL');
      return;
    }
    setStatus('checking');
    setErrorMsg('');
    try {
      const res = await fetch(`${trimmed}/health`, { mode: 'cors' });
      if (res.ok) {
        saveApiUrl(trimmed);
        setStatus('ok');
        setTimeout(() => onComplete(), 800);
      } else {
        setStatus('error');
        setErrorMsg(`Server responded ${res.status}`);
      }
    } catch {
      setStatus('error');
      setErrorMsg('Cannot reach server. Check address and try again.');
    }
  };

  const handleSkip = () => {
    // Keep default, proceed without saving
    onComplete();
  };

  if (!isNative && getStoredApiUrl()) {
    return null;
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 p-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-xl p-8 border border-gray-100">
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <span className="text-2xl">🚆</span>
          </div>
          <h1 className="text-2xl font-bold text-gray-900">{t('setup_title')}</h1>
          <p className="text-gray-600 mt-2">{t('setup_subtitle')}</p>
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              {t('setup_server_label')}
            </label>
            <input
              type="url"
              className="w-full px-4 py-3 bg-gray-50 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none transition-all"
              placeholder="http://192.168.1.50:8787/api"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              required
            />
            <p className="text-xs text-gray-500 mt-1">
              {t('setup_server_hint')}
            </p>
          </div>

          {status === 'checking' && (
            <div className="flex items-center gap-3 text-sm text-gray-600">
              <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
              <span>{t('setup_checking')}</span>
            </div>
          )}

          {status === 'error' && (
            <div className="px-4 py-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
              {errorMsg}
            </div>
          )}

          {status === 'ok' && (
            <div className="px-4 py-3 bg-green-50 border border-green-200 rounded-lg text-sm text-green-700">
              {t('setup_connected')}
            </div>
          )}

          <div className="flex gap-3 pt-4">
            <button
              type="submit"
              disabled={status === 'checking'}
              className={`flex-1 px-6 py-3 bg-green-600 hover:bg-green-700 disabled:bg-green-300 text-white rounded-lg font-medium transition-colors ${status === 'checking' ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              {status === 'checking' ? t('setup_checking_btn') : t('setup_save_btn')}
            </button>
            {!isNative && (
              <button
                type="button"
                onClick={handleSkip}
                className="px-6 py-3 text-gray-600 hover:text-gray-900 hover:underline"
              >
                {t('setup_skip_btn')}
              </button>
            )}
          </div>
        </form>

        <div className="mt-6 pt-6 border-t border-gray-100">
          <p className="text-xs text-gray-400 text-center">
            {t('setup_default')}: {getDefaultApiBaseUrl()}
          </p>
        </div>
      </div>
    </div>
  );
};

