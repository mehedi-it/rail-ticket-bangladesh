import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useI18n } from '../i18n';
import { useAuth } from '../auth';
import { DESIGN_TOKENS, getApiBaseUrl } from '@rail-bd/core-rules';
import { ServerConfigModal } from './ServerConfigModal';
import { Menu, X, Phone, Mail, User, Globe, Server } from 'lucide-react';

export const TopHeader: React.FC = () => {
  const { lang, toggleLang, t } = useI18n();
  const { activeRole, isDemoMode, loginWithDemoRole } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [apiStatus, setApiStatus] = useState<'checking' | 'ok' | 'down'>('checking');
  const isNativeShell =
    typeof window !== 'undefined' && ('__TAURI_INTERNALS__' in window || 'Capacitor' in window);
  const [serverModalOpen, setServerModalOpen] = useState<boolean>(() => {
    if (!isNativeShell) return false;
    try {
      return !localStorage.getItem('rail_bd_api_url');
    } catch {
      return false;
    }
  });

  useEffect(() => {
    if (!import.meta.env.DEV) return;
    let active = true;
    const checkHealth = async () => {
      try {
        const res = await fetch(`${getApiBaseUrl(import.meta.env.VITE_API_URL)}/health`);
        if (active) setApiStatus(res.ok ? 'ok' : 'down');
      } catch {
        if (active) setApiStatus('down');
      }
    };
    checkHealth();
    const timer = setInterval(checkHealth, 10000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);

  const navLinks = [
    { path: '/', label: t('nav_home') },
    { path: '/search', label: t('nav_search') },
    { path: '/dashboard', label: t('nav_tickets') },
    { path: '/verify', label: t('nav_verify') },
    { path: '/refund', label: t('nav_refund') },
    { path: '/notices', label: t('nav_notices') },
    { path: '/help', label: t('nav_help') },
    { path: '/contact', label: t('nav_contact') },
  ];

  const isActive = (p: string) =>
    p === '/' ? location.pathname === '/' : location.pathname.startsWith(p);

  return (
    <header className="sticky top-0 z-50 bg-white border-b border-gray-200 shadow-sm">
      {/* Top Utility Bar */}
      <div className="bg-slate-50 border-b border-gray-200 text-sm">
        <div className="max-w-[1200px] mx-auto px-4 lg:px-8 h-9 flex items-center justify-between gap-2">
          <div className="flex items-center gap-4 text-gray-700">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <Phone className="w-3.5 h-3.5 text-[#006A4E]" aria-hidden="true" />
              <span>{t('helpline_label')}</span>
            </span>
            <Link
              to="/inbox"
              className="hidden sm:inline-flex items-center gap-1 text-[#006A4E] hover:underline font-medium"
            >
              <Mail className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t('nav_inbox')}</span>
            </Link>
            {import.meta.env.DEV && (
              <span
                data-testid="dev-connection-status"
                className={`hidden md:inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-bold ${
                  apiStatus === 'ok'
                    ? 'bg-emerald-100 text-emerald-800'
                    : apiStatus === 'down'
                    ? 'bg-red-100 text-red-800'
                    : 'bg-gray-100 text-gray-600'
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    apiStatus === 'ok' ? 'bg-emerald-600' : apiStatus === 'down' ? 'bg-red-600' : 'bg-gray-400'
                  }`}
                />
                <span>{apiStatus === 'ok' ? 'DEV: API OK' : apiStatus === 'down' ? 'DEV: API Offline' : 'DEV: Checking'}</span>
              </span>
            )}
          </div>

          <div className="flex items-center gap-3">
            {(import.meta.env.DEV || isNativeShell) && (
              <button
                type="button"
                onClick={() => setServerModalOpen(true)}
                title={lang === 'bn' ? 'সার্ভার ঠিকানা পরিবর্তন করুন' : 'Configure Server URL'}
                className="hidden md:inline-flex items-center gap-1 px-2 py-0.5 rounded border border-gray-300 bg-white text-gray-700 hover:bg-gray-50 text-[11px] font-semibold"
              >
                <Server className="w-3 h-3 text-[#006A4E]" aria-hidden="true" />
                <span>{lang === 'bn' ? 'সার্ভার' : 'Server'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={toggleLang}
              aria-label="Toggle language between Bangla and English"
              className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border border-[#006A4E]/30 bg-white text-[#006A4E] font-bold text-xs hover:bg-[#ECFDF5] focus:outline-none focus:ring-2 focus:ring-[#006A4E]"
            >
              <Globe className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{lang === 'bn' ? 'বাংলা | EN' : 'EN | বাংলা'}</span>
            </button>

            <Link
              to="/login"
              className="text-gray-700 hover:text-[#006A4E] font-medium text-xs sm:text-sm"
            >
              {t('nav_login')}
            </Link>
            <span className="text-gray-300" aria-hidden="true">|</span>
            <Link
              to="/register"
              className="inline-flex items-center gap-1 text-[#006A4E] hover:underline font-semibold text-xs sm:text-sm"
            >
              <User className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t('nav_register')}</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Demo Quick Role Switcher Bar */}
      {isDemoMode && (
        <div
          data-testid="quick-role-switcher"
          className="bg-[#004D38] text-white text-xs border-b border-emerald-900/40"
        >
          <div className="max-w-[1200px] mx-auto px-4 lg:px-8 py-1.5 flex flex-wrap items-center justify-between gap-2">
            <span className="font-semibold text-emerald-100">
              {lang === 'bn' ? 'দ্রুত রোল সুইচার:' : 'Quick Role Switcher:'}{' '}
              {activeRole ? `(${activeRole})` : ''}
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { role: 'PASSENGER', labelBn: 'যাত্রী (/dashboard)', labelEn: 'Passenger (/dashboard)' },
                  { role: 'SUPER_ADMIN', labelBn: 'অ্যাডমিন (/admin)', labelEn: 'Admin (/admin)' },
                  { role: 'TICKET_COUNTER', labelBn: 'কাউন্টার POS (/admin)', labelEn: 'Counter POS (/admin)' },
                  { role: 'TICKET_CHECKER', labelBn: 'টিটিই পরিদর্শক (/inspector)', labelEn: 'TTE Inspector (/inspector)' },
                ] as const
              ).map((item) => (
                <button
                  key={item.role}
                  type="button"
                  data-testid={`quick-switch-${item.role}`}
                  onClick={async () => {
                    const res = await loginWithDemoRole(item.role);
                    navigate(res.route);
                  }}
                  className={`px-2.5 py-0.5 rounded font-bold transition-colors ${
                    activeRole === item.role
                      ? 'bg-amber-400 text-gray-900'
                      : 'bg-white/15 hover:bg-white/25 text-white'
                  }`}
                >
                  {lang === 'bn' ? item.labelBn : item.labelEn}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Main Navigation Bar */}
      <div className="max-w-[1200px] mx-auto px-4 lg:px-8 h-[72px] flex items-center justify-between gap-4">
        <Link
          to="/"
          className="flex items-center gap-3 focus:outline-none focus:ring-2 focus:ring-[#006A4E] rounded-lg p-1"
        >
          <img
            src="/media/branding/bd-railway-logo.svg"
            alt={t('app_title')}
            className="w-11 h-11 object-contain"
          />
          <div>
            <div className="text-lg font-bold text-[#B45309] leading-tight">
              {t('app_title')}
            </div>
            <div className="text-xs font-semibold text-[#006A4E]">
              {t('demo_subtitle')}
            </div>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav aria-label="Main Navigation" className="hidden lg:flex items-center gap-5">
          {navLinks.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={`py-2 text-[15px] font-semibold transition-colors border-b-2 focus:outline-none focus:ring-2 focus:ring-[#006A4E] rounded-t ${
                isActive(item.path)
                  ? 'text-[#006A4E] border-[#006A4E]'
                  : 'text-gray-700 border-transparent hover:text-[#006A4E]'
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        {/* Mobile Hamburger */}
        <button
          type="button"
          onClick={() => setMobileMenuOpen((v) => !v)}
          aria-expanded={mobileMenuOpen}
          aria-label="Toggle navigation menu"
          className="lg:hidden p-2 rounded-lg border border-gray-200 text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-[#006A4E]"
        >
          {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {/* Mobile Nav Drawer */}
      {mobileMenuOpen && (
        <nav
          aria-label="Mobile Navigation"
          className="lg:hidden bg-white border-t border-gray-200 px-4 py-3 space-y-1"
        >
          {navLinks.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              onClick={() => setMobileMenuOpen(false)}
              className={`block px-3 py-2.5 rounded-lg text-base font-semibold ${
                isActive(item.path)
                  ? 'bg-[#ECFDF5] text-[#006A4E]'
                  : 'text-gray-700 hover:bg-gray-50'
              }`}
            >
              {item.label}
            </Link>
          ))}
          <Link
            to="/inbox"
            onClick={() => setMobileMenuOpen(false)}
            className="block px-3 py-2.5 rounded-lg text-base font-semibold text-gray-700 hover:bg-gray-50"
          >
            {t('nav_inbox')}
          </Link>
        </nav>
      )}
      <ServerConfigModal isOpen={serverModalOpen} onClose={() => setServerModalOpen(false)} lang={lang} />
    </header>
  );
};

export const Footer: React.FC = () => {
  const { lang, t } = useI18n();

  return (
    <footer className="mt-12 bg-white">
      {/* Persistent Open-Source Demo Disclaimer */}
      <div className="bg-amber-50 border-t border-b border-amber-200 py-3 px-4">
        <p className="max-w-[1200px] mx-auto text-center text-sm font-semibold text-amber-900">
          {DESIGN_TOKENS.disclaimer.combined}
        </p>
      </div>

      {/* Main Footer Columns matching Reference + Attribution */}
      <div className="border-t-2 border-[#006A4E] bg-slate-50 py-8 px-4 lg:px-8">
        <div className="max-w-[1200px] mx-auto grid grid-cols-1 md:grid-cols-3 gap-6 items-center text-sm">
          {/* Left: Attribution */}
          <div className="space-y-1.5 text-center md:text-left">
            <p className="text-gray-700">
              {lang === 'bn' ? 'ডেভেলপমেন্ট ও রক্ষণাবেক্ষণে ' : 'Developed & Maintained by '}
              <a
                href={DESIGN_TOKENS.attribution.developerUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-bold text-[#006A4E] hover:underline"
              >
                {DESIGN_TOKENS.attribution.developer}
              </a>
            </p>
            <p className="text-gray-600 flex items-center justify-center md:justify-start gap-1.5">
              <img src="/media/icons/whatsapp.svg" alt="WhatsApp" className="w-4 h-4" />
              <span>{lang === 'bn' ? 'সাপোর্ট / হোয়াটসঅ্যাপ:' : 'Support / WhatsApp:'}</span>
              <a
                href={DESIGN_TOKENS.attribution.supportWhatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-bold text-[#006A4E] hover:underline"
              >
                {DESIGN_TOKENS.attribution.supportPhone}
              </a>
            </p>
          </div>

          {/* Center: Links */}
          <div className="flex flex-wrap items-center justify-center gap-4 font-semibold text-gray-700">
            <Link to="/help" className="hover:text-[#006A4E] hover:underline">
              {lang === 'bn' ? 'শর্তাবলী' : 'Terms & Conditions'}
            </Link>
            <span className="text-gray-300" aria-hidden="true">|</span>
            <Link to="/help" className="hover:text-[#006A4E] hover:underline">
              {lang === 'bn' ? 'গোপনীয়তা নীতি' : 'Privacy Policy'}
            </Link>
            <span className="text-gray-300" aria-hidden="true">|</span>
            <Link to="/verify" className="hover:text-[#006A4E] hover:underline">
              {t('nav_verify')}
            </Link>
          </div>

          {/* Right: Demo Brand Lockup */}
          <div className="flex items-center justify-center md:justify-end gap-3">
            <img
              src="/media/branding/bd-railway-logo.svg"
              alt={t('app_title')}
              className="w-10 h-10 object-contain"
            />
            <div className="text-left">
              <div className="font-bold text-[#B45309]">{t('app_title')}</div>
              <div className="text-xs font-semibold text-[#006A4E]">{t('demo_subtitle')}</div>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};
