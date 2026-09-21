import React, { useState } from 'react';
import { getApiBaseUrl } from '@rail-bd/core-rules';
import { Server, CheckCircle2, XCircle, X } from 'lucide-react';

interface ServerConfigModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang: 'bn' | 'en';
}

export const ServerConfigModal: React.FC<ServerConfigModalProps> = ({ isOpen, onClose, lang }) => {
  const [url, setUrl] = useState<string>(() => {
    try {
      return localStorage.getItem('rail_bd_api_url') || getApiBaseUrl(import.meta.env.VITE_API_URL);
    } catch {
      return 'http://localhost:8787/api';
    }
  });
  const [testState, setTestState] = useState<'idle' | 'testing' | 'ok' | 'fail'>('idle');
  const [errorMsg, setErrorMsg] = useState('');

  if (!isOpen) return null;

  const handleTestAndSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = url.trim().replace(/\/+$/, '');
    if (!/^https?:\/\/.+/i.test(cleaned)) {
      setTestState('fail');
      setErrorMsg(lang === 'bn' ? 'সঠিক http:// বা https:// ঠিকানা দিন।' : 'Enter a valid http:// or https:// URL.');
      return;
    }

    setTestState('testing');
    setErrorMsg('');
    try {
      const res = await fetch(`${cleaned}/health`);
      if (res.ok) {
        localStorage.setItem('rail_bd_api_url', cleaned);
        setTestState('ok');
        setTimeout(() => {
          onClose();
          window.location.reload();
        }, 500);
      } else {
        setTestState('fail');
        setErrorMsg(`HTTP ${res.status}`);
      }
    } catch {
      setTestState('fail');
      setErrorMsg(lang === 'bn' ? 'সার্ভারে সংযোগ করা যায়নি।' : 'Could not reach server at this address.');
    }
  };

  return (
    <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
        <div className="flex items-center justify-between border-b border-gray-100 pb-3">
          <div className="flex items-center gap-2 text-[#006A4E] font-bold text-lg">
            <Server className="w-5 h-5" aria-hidden="true" />
            <span>{lang === 'bn' ? 'সার্ভার ঠিকানা সেটআপ' : 'Server Address Setup'}</span>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="p-1 rounded-lg hover:bg-gray-100">
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-sm text-gray-600">
          {lang === 'bn'
            ? 'ডেস্কটপ বা মোবাইল অ্যাপ থেকে আপনার লোকাল/ল্যান (LAN) API সার্ভারের ঠিকানা দিন।'
            : 'Configure the API server URL for this desktop/mobile app (e.g., your LAN dev machine IP).'}
        </p>

        <form onSubmit={handleTestAndSave} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">API Base URL</label>
            <input
              type="url"
              required
              value={url}
              onChange={(e) => {
                setUrl(e.target.value);
                setTestState('idle');
              }}
              placeholder="http://192.168.0.100:8787/api"
              className="w-full px-3.5 py-2.5 border border-gray-300 rounded-lg text-sm font-mono"
            />
          </div>

          {testState === 'ok' && (
            <div className="flex items-center gap-2 text-sm font-bold text-emerald-700 bg-emerald-50 p-2.5 rounded-lg">
              <CheckCircle2 className="w-4 h-4" />
              <span>{lang === 'bn' ? 'সংযোগ সফল! সংরক্ষণ করা হচ্ছে...' : 'Connected! Saving...'}</span>
            </div>
          )}

          {testState === 'fail' && (
            <div className="flex items-center gap-2 text-sm font-semibold text-red-700 bg-red-50 p-2.5 rounded-lg">
              <XCircle className="w-4 h-4" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => {
                localStorage.setItem('rail_bd_api_url', url.trim().replace(/\/+$/, ''));
                onClose();
              }}
              className="flex-1 py-2.5 border border-gray-300 rounded-lg text-sm font-bold text-gray-700"
            >
              {lang === 'bn' ? 'পরে সেট করব' : 'Skip for now'}
            </button>
            <button
              type="submit"
              disabled={testState === 'testing'}
              className="flex-1 py-2.5 bg-[#006A4E] hover:bg-[#00523C] text-white rounded-lg text-sm font-bold"
            >
              {testState === 'testing'
                ? lang === 'bn'
                  ? 'পরীক্ষা করা হচ্ছে...'
                  : 'Testing...'
                : lang === 'bn'
                ? 'পরীক্ষা ও সংরক্ষণ'
                : 'Test & Save'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
