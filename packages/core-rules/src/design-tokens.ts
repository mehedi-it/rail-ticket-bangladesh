/**
 * Shared Design Tokens for Rail Ticket Bangladesh (Open-Source Demo)
 * Used across apps/web-pwa, apps/admin-console, and apps/inspector-app.
 */
export const DESIGN_TOKENS = {
  colors: {
    primary: '#006A4E',
    primaryHover: '#00523C',
    primaryMuted: '#8FB3A4',
    primaryLight: '#ECFDF5',
    accentAmber: '#D97706',
    accentAmberBg: '#FFFBEB',
    brandGold: '#B45309',
    bgPage: '#FFFFFF',
    bgSubtle: '#F8FAFC',
    heroGradStart: '#E6F4F1',
    heroGradEnd: '#F0F9FF',
    textPrimary: '#1F2937',
    textSecondary: '#4B5563',
    textMuted: '#6B7280',
    border: '#E5E7EB',
    danger: '#DC2626',
    dangerBg: '#FEF2F2',
  },
  spacing: {
    containerMax: '1200px',
    sectionY: '48px',
    cardPadding: '24px',
  },
  radius: {
    sm: '6px',
    md: '10px',
    lg: '14px',
    xl: '18px',
    pill: '9999px',
  },
  shadows: {
    card: '0 2px 8px rgba(0, 0, 0, 0.06)',
    elevated: '0 8px 24px rgba(0, 106, 78, 0.08)',
  },
  typography: {
    fontFamily: "'Noto Serif Bengali', system-ui, -apple-system, sans-serif",
    baseSizePx: 16,
    scale: {
      xs: '0.875rem',
      sm: '0.9375rem',
      base: '1rem',
      lg: '1.125rem',
      xl: '1.25rem',
      '2xl': '1.5rem',
      '3xl': '1.875rem',
    },
  },
  disclaimer: {
    bn: 'ওপেন-সোর্স ডেমো প্রকল্প — প্রকৃত টিকিট বা লেনদেন নয়',
    en: 'Open-source demo — not a real ticket or transaction.',
    combined: 'ওপেন-সোর্স ডেমো প্রকল্প — প্রকৃত টিকিট বা লেনদেন নয় / Open-source demo — not a real ticket or transaction.',
  },
  attribution: {
    developer: 'Mehedi IT Solution',
    developerUrl: 'https://mehediit.com',
    supportPhone: '01788326333',
    supportWhatsappUrl: 'https://wa.me/8801788326333',
  },
} as const;

export const CLASS_GUIDE = [
  { code: 'AC_B', nameEn: 'AC-B (AC Berth)', nameBn: 'এসি-বি (এসি বার্থ)', descEn: 'AC cabin berth (nighttime)', descBn: 'শীতাতপ নিয়ন্ত্রিত কেবিন বার্থ (রাত্রিকালীন)', vatPercent: 15, beddingBdt: 50 },
  { code: 'AC_S', nameEn: 'AC-S (AC Seat)', nameBn: 'এসি-এস (এসি সিট)', descEn: 'AC cabin seat (daytime)', descBn: 'শীতাতপ নিয়ন্ত্রিত কেবিন সিট (দিবাকালীন)', vatPercent: 15, beddingBdt: 0 },
  { code: 'SNIGDHA', nameEn: 'Snigdha', nameBn: 'স্নিগ্ধা', descEn: 'AC chair', descBn: 'শীতাতপ নিয়ন্ত্রিত চেয়ার কোচ', vatPercent: 15, beddingBdt: 0 },
  { code: 'F_BERTH', nameEn: 'F-Berth (First Class Berth)', nameBn: 'এফ-বার্থ (প্রথম শ্রেণি বার্থ)', descEn: 'Non-AC cabin berth (nighttime)', descBn: 'নন-এসি প্রথম শ্রেণি কেবিন বার্থ (রাত্রিকালীন)', vatPercent: 15, beddingBdt: 50 },
  { code: 'F_SEAT', nameEn: 'F-Seat (First Class Seat)', nameBn: 'এফ-সিট (প্রথম শ্রেণি সিট)', descEn: 'Non-AC cabin seat (daytime)', descBn: 'নন-এসি প্রথম শ্রেণি কেবিন সিট (দিবাকালীন)', vatPercent: 15, beddingBdt: 0 },
  { code: 'F_CHAIR', nameEn: 'F-Chair (First Class Chair)', nameBn: 'এফ-চেয়ার (প্রথম শ্রেণি চেয়ার)', descEn: 'Non-AC first-class chair', descBn: 'নন-এসি প্রথম শ্রেণি চেয়ার', vatPercent: 15, beddingBdt: 0 },
  { code: 'S_CHAIR', nameEn: 'S-Chair (Shovan Chair)', nameBn: 'এস-চেয়ার (শোভন চেয়ার)', descEn: 'Non-AC chair', descBn: 'নন-এসি শোভন চেয়ার', vatPercent: 0, beddingBdt: 0 },
  { code: 'SHOVON', nameEn: 'Shovan', nameBn: 'শোভন', descEn: 'Non-AC flat bench seat', descBn: 'নন-এসি সাধারণ বেঞ্চ সিট', vatPercent: 0, beddingBdt: 0 },
  { code: 'SHULOV', nameEn: 'Shulov', nameBn: 'সুলভ', descEn: 'Non-AC wooden bench seat', descBn: 'নন-এসি সুলভ কাঠের বেঞ্চ সিট', vatPercent: 0, beddingBdt: 0 },
] as const;
