import * as fs from 'fs';
import * as path from 'path';
import * as crypto from 'crypto';

interface MediaItem {
  category: 'LOGO' | 'HERO_BANNER' | 'TRAIN_PHOTO' | 'STATION_PHOTO' | 'PAYMENT_ICON' | 'NOTICE_ATTACHMENT';
  filename: string;
  subfolder: string;
  mimeType: string;
  altEn: string;
  altBn: string;
  content: string; // SVG content
}

const mediaItems: MediaItem[] = [
  // 1. BRANDING & LOGOS
  {
    category: 'LOGO',
    filename: 'bd-railway-logo.svg',
    subfolder: 'branding',
    mimeType: 'image/svg+xml',
    altEn: 'Official Bangladesh Railway Emblem',
    altBn: 'বাংলাদেশ রেলওয়ের সরকারি প্রতীক',
    content: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120">
      <circle cx="60" cy="60" r="56" fill="#006A4E" stroke="#D97706" stroke-width="4"/>
      <circle cx="60" cy="60" r="46" fill="#FFFFFF"/>
      <circle cx="60" cy="60" r="42" fill="#006A4E"/>
      <circle cx="60" cy="60" r="28" fill="#F42A41"/>
      <!-- Railway Track & Wheel Silhouette -->
      <path d="M42 74 L46 46 L74 46 L78 74 Z" fill="#FFFFFF"/>
      <line x1="42" y1="74" x2="78" y2="74" stroke="#006A4E" stroke-width="3"/>
      <line x1="44" y1="65" x2="76" y2="65" stroke="#006A4E" stroke-width="2.5"/>
      <line x1="45" y1="56" x2="75" y2="56" stroke="#006A4E" stroke-width="2.5"/>
      <circle cx="60" cy="40" r="5" fill="#D97706"/>
      <path d="M57 32 L60 26 L63 32 Z" fill="#D97706"/>
      <!-- Star Emblems -->
      <polygon points="26,60 28,64 33,64 29,67 31,72 26,69 21,72 23,67 19,64 24,64" fill="#D97706"/>
      <polygon points="94,60 96,64 101,64 97,67 99,72 94,69 89,72 91,67 87,64 92,64" fill="#D97706"/>
      <!-- Text Ring Elements -->
      <text x="60" y="21" font-family="'Noto Serif Bengali', serif" font-size="8.5" font-weight="bold" fill="#FFFFFF" text-anchor="middle">বাংলাদেশ রেলওয়ে</text>
      <text x="60" y="106" font-family="sans-serif" font-size="7" font-weight="bold" fill="#D97706" text-anchor="middle" letter-spacing="1">BANGLADESH RAILWAY</text>
    </svg>`,
  },

  // 2. HERO & TRAIN PHOTOS
  {
    category: 'HERO_BANNER',
    filename: 'hero-suborno-banner.svg',
    subfolder: 'trains',
    mimeType: 'image/svg+xml',
    altEn: 'Suborno Express 701/702 Premier Non-Stop Intercity Train',
    altBn: 'সুবর্ণ এক্সপ্রেস ৭০১/৭০২ বিরতিহীন আন্তঃনগর ট্রেন',
    content: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 600" width="1200" height="600">
      <defs>
        <linearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#0284C7"/>
          <stop offset="50%" stop-color="#38BDF8"/>
          <stop offset="85%" stop-color="#BAE6FD"/>
          <stop offset="100%" stop-color="#F8FAFC"/>
        </linearGradient>
        <linearGradient id="trainGrad" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#006A4E"/>
          <stop offset="50%" stop-color="#004D38"/>
          <stop offset="100%" stop-color="#006A4E"/>
        </linearGradient>
      </defs>
      <rect width="1200" height="600" fill="url(#skyGrad)"/>
      <!-- Distant Hills & Trees -->
      <path d="M0 420 Q200 370 450 400 T900 380 Q1050 370 1200 410 L1200 600 L0 600 Z" fill="#047857" opacity="0.4"/>
      <path d="M0 450 Q300 410 650 430 T1200 440 L1200 600 L0 600 Z" fill="#065F46" opacity="0.7"/>
      <!-- Embankment & Track Ballast -->
      <polygon points="0,520 1200,500 1200,600 0,600" fill="#475569"/>
      <polygon points="0,525 1200,505 1200,540 0,560" fill="#334155"/>
      <line x1="0" y1="522" x2="1200" y2="502" stroke="#94A3B8" stroke-width="4"/>
      <line x1="0" y1="535" x2="1200" y2="515" stroke="#94A3B8" stroke-width="4"/>
      <!-- Suborno Express Train Locomotive & Coaches -->
      <!-- Locomotive 2900 Class -->
      <path d="M50 460 L120 445 L350 445 L350 535 L50 535 Z" fill="#DC2626" rx="8"/>
      <path d="M50 480 L140 450 L340 450 L340 520 L70 520 Z" fill="#006A4E"/>
      <rect x="140" y="458" width="55" height="30" rx="4" fill="#0F172A"/>
      <circle cx="100" cy="500" r="10" fill="#FEF08A"/>
      <!-- Locomotive Stripes -->
      <rect x="50" y="492" width="300" height="8" fill="#FACC15"/>
      <!-- Coach 1 (Snigdha AC) -->
      <rect x="360" y="445" width="260" height="85" rx="6" fill="#F8FAFC" stroke="#006A4E" stroke-width="4"/>
      <rect x="360" y="475" width="260" height="22" fill="#006A4E"/>
      <rect x="360" y="497" width="260" height="5" fill="#DC2626"/>
      <!-- Windows -->
      <rect x="375" y="455" width="30" height="18" rx="2" fill="#0284C7"/>
      <rect x="420" y="455" width="30" height="18" rx="2" fill="#0284C7"/>
      <rect x="465" y="455" width="30" height="18" rx="2" fill="#0284C7"/>
      <rect x="510" y="455" width="30" height="18" rx="2" fill="#0284C7"/>
      <rect x="555" y="455" width="30" height="18" rx="2" fill="#0284C7"/>
      <!-- Coach 2 (Shovon Chair) -->
      <rect x="630" y="445" width="260" height="85" rx="6" fill="#F8FAFC" stroke="#006A4E" stroke-width="4"/>
      <rect x="630" y="475" width="260" height="22" fill="#006A4E"/>
      <rect x="630" y="497" width="260" height="5" fill="#DC2626"/>
      <!-- Windows -->
      <rect x="645" y="455" width="30" height="18" rx="2" fill="#0284C7"/>
      <rect x="690" y="455" width="30" height="18" rx="2" fill="#0284C7"/>
      <rect x="735" y="455" width="30" height="18" rx="2" fill="#0284C7"/>
      <rect x="780" y="455" width="30" height="18" rx="2" fill="#0284C7"/>
      <rect x="825" y="455" width="30" height="18" rx="2" fill="#0284C7"/>
      <!-- Coach 3 -->
      <rect x="900" y="445" width="260" height="85" rx="6" fill="#F8FAFC" stroke="#006A4E" stroke-width="4"/>
      <rect x="900" y="475" width="260" height="22" fill="#006A4E"/>
      <rect x="900" y="497" width="260" height="5" fill="#DC2626"/>
      <!-- Train Info Badge Overlay -->
      <rect x="60" y="60" width="480" height="140" rx="12" fill="#003828" fill-opacity="0.9" stroke="#D97706" stroke-width="2"/>
      <text x="90" y="105" font-family="'PT Serif', serif" font-size="28" font-weight="bold" fill="#FFFFFF">SUBORNO EXPRESS (701/702)</text>
      <text x="90" y="135" font-family="'Noto Serif Bengali', serif" font-size="20" font-weight="600" fill="#FEF08A">সুবর্ণ এক্সপ্রেস • ঢাকা ⇌ চট্টগ্রাম নন-স্টপ</text>
      <text x="90" y="165" font-family="'PT Sans', sans-serif" font-size="14" fill="#E2E8F0">Flagship Eastern Zone Premier Intercity • Top Speed 100 km/h</text>
    </svg>`,
  },

  {
    category: 'TRAIN_PHOTO',
    filename: 'sonar-bangla-express.svg',
    subfolder: 'trains',
    mimeType: 'image/svg+xml',
    altEn: 'Sonar Bangla Express 787/788 Air-Conditioned High Speed Intercity',
    altBn: 'সোনার বাংলা এক্সপ্রেস ৭৮৭/৭৮৮ আধুনিক আন্তঃনগর ট্রেন',
    content: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 450" width="800" height="450">
      <defs>
        <linearGradient id="bgSonar" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#064E3B"/>
          <stop offset="100%" stop-color="#022C22"/>
        </linearGradient>
      </defs>
      <rect width="800" height="450" fill="url(#bgSonar)"/>
      <circle cx="700" cy="100" r="140" fill="#F42A41" opacity="0.3"/>
      <!-- Train Rake Profile -->
      <rect x="40" y="240" width="720" height="120" rx="10" fill="#FFFFFF" stroke="#D97706" stroke-width="3"/>
      <rect x="40" y="280" width="720" height="35" fill="#006A4E"/>
      <rect x="40" y="315" width="720" height="8" fill="#F42A41"/>
      <!-- Windows -->
      <rect x="70" y="255" width="60" height="20" rx="3" fill="#0369A1"/>
      <rect x="150" y="255" width="60" height="20" rx="3" fill="#0369A1"/>
      <rect x="230" y="255" width="60" height="20" rx="3" fill="#0369A1"/>
      <rect x="310" y="255" width="60" height="20" rx="3" fill="#0369A1"/>
      <rect x="390" y="255" width="60" height="20" rx="3" fill="#0369A1"/>
      <rect x="470" y="255" width="60" height="20" rx="3" fill="#0369A1"/>
      <rect x="550" y="255" width="60" height="20" rx="3" fill="#0369A1"/>
      <rect x="630" y="255" width="60" height="20" rx="3" fill="#0369A1"/>
      <!-- Wheels & Tracks -->
      <line x1="20" y1="375" x2="780" y2="375" stroke="#94A3B8" stroke-width="6"/>
      <circle cx="100" cy="370" r="12" fill="#1E293B"/>
      <circle cx="180" cy="370" r="12" fill="#1E293B"/>
      <circle cx="600" cy="370" r="12" fill="#1E293B"/>
      <circle cx="680" cy="370" r="12" fill="#1E293B"/>
      <!-- Banner Details -->
      <text x="50" y="80" font-family="'PT Serif', serif" font-size="32" font-weight="bold" fill="#FCD34D">SONAR BANGLA EXPRESS</text>
      <text x="50" y="120" font-family="'Noto Serif Bengali', serif" font-size="24" font-weight="600" fill="#FFFFFF">সোনার বাংলা এক্সপ্রেস (৭৮৭/৭৮৮)</text>
      <text x="50" y="160" font-family="'PT Sans', sans-serif" font-size="16" fill="#94A3B8">Dhaka ⇌ Chattogram • Premier AC Berth & Snigdha Express</text>
    </svg>`,
  },

  {
    category: 'TRAIN_PHOTO',
    filename: 'padma-bridge-rail.svg',
    subfolder: 'trains',
    mimeType: 'image/svg+xml',
    altEn: 'Padma Multipurpose Bridge Rail Link Connecting Dhaka to South-Western Bangladesh',
    altBn: 'পদ্মা সেতু রেল সংযোগ - দক্ষিণ-পশ্চিমাঞ্চলের প্রবেশদ্বার',
    content: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 450" width="800" height="450">
      <defs>
        <linearGradient id="waterGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#0284C7"/>
          <stop offset="100%" stop-color="#0369A1"/>
        </linearGradient>
      </defs>
      <!-- Sunset Sky -->
      <rect width="800" height="280" fill="#FEF3C7"/>
      <circle cx="400" cy="180" r="70" fill="#F97316" opacity="0.8"/>
      <!-- Padma River Water -->
      <rect y="280" width="800" height="170" fill="url(#waterGrad)"/>
      <!-- Steel Truss Bridge (Padma Bridge Model) -->
      <rect x="0" y="210" width="800" height="20" fill="#475569"/>
      <!-- Truss Triangles -->
      <polygon points="50,210 100,160 150,210" fill="none" stroke="#006A4E" stroke-width="8"/>
      <polygon points="150,210 200,160 250,210" fill="none" stroke="#006A4E" stroke-width="8"/>
      <polygon points="250,210 300,160 350,210" fill="none" stroke="#006A4E" stroke-width="8"/>
      <polygon points="350,210 400,160 450,210" fill="none" stroke="#006A4E" stroke-width="8"/>
      <polygon points="450,210 500,160 550,210" fill="none" stroke="#006A4E" stroke-width="8"/>
      <polygon points="550,210 600,160 650,210" fill="none" stroke="#006A4E" stroke-width="8"/>
      <polygon points="650,210 700,160 750,210" fill="none" stroke="#006A4E" stroke-width="8"/>
      <line x1="0" y1="160" x2="800" y2="160" stroke="#006A4E" stroke-width="8"/>
      <!-- Concrete Pillars -->
      <rect x="80" y="225" width="40" height="90" fill="#E2E8F0" stroke="#94A3B8"/>
      <rect x="280" y="225" width="40" height="90" fill="#E2E8F0" stroke="#94A3B8"/>
      <rect x="480" y="225" width="40" height="90" fill="#E2E8F0" stroke="#94A3B8"/>
      <rect x="680" y="225" width="40" height="90" fill="#E2E8F0" stroke="#94A3B8"/>
      <!-- Train crossing on lower deck -->
      <rect x="180" y="195" width="420" height="20" rx="4" fill="#DC2626"/>
      <rect x="180" y="200" width="420" height="8" fill="#FACC15"/>
      <!-- Overlay Text -->
      <rect x="40" y="40" width="440" height="95" rx="8" fill="#003828" fill-opacity="0.85" stroke="#D97706" stroke-width="2"/>
      <text x="60" y="75" font-family="'PT Serif', serif" font-size="22" font-weight="bold" fill="#FFFFFF">PADMA BRIDGE RAIL LINK</text>
      <text x="60" y="105" font-family="'Noto Serif Bengali', serif" font-size="16" font-weight="600" fill="#FEF08A">পদ্মা সেতু রেল সংযোগ • সুন্দরবন ও বেনাপোল এক্সপ্রেস</text>
    </svg>`,
  },

  {
    category: 'TRAIN_PHOTO',
    filename: 'coxs-bazar-express.svg',
    subfolder: 'trains',
    mimeType: 'image/svg+xml',
    altEn: "Cox's Bazar Express 813/814 World Iconic Oyster Station Rail Route",
    altBn: 'কক্সবাজার এক্সপ্রেস ৮১৩/৮১৪ ঝিনুক আকৃতির আন্তর্জাতিক স্টেশন',
    content: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 450" width="800" height="450">
      <rect width="800" height="450" fill="#0C4A6E"/>
      <!-- Ocean Horizon -->
      <path d="M0 260 Q200 240 400 255 T800 250 L800 450 L0 450 Z" fill="#0284C7"/>
      <path d="M0 320 Q200 305 400 315 T800 310 L800 450 L0 450 Z" fill="#0369A1"/>
      <!-- Sandy Shore -->
      <polygon points="0,380 800,340 800,450 0,450" fill="#FDE047" opacity="0.6"/>
      <!-- Iconic Oyster Shape Roof Architecture -->
      <path d="M220 220 Q400 120 580 220 Q400 170 220 220 Z" fill="#FFFFFF" stroke="#006A4E" stroke-width="4"/>
      <path d="M260 220 Q400 150 540 220" fill="none" stroke="#D97706" stroke-width="3"/>
      <!-- Coastal Rail Track & Train -->
      <line x1="0" y1="390" x2="800" y2="390" stroke="#E2E8F0" stroke-width="5"/>
      <rect x="250" y="340" width="300" height="45" rx="5" fill="#006A4E"/>
      <rect x="250" y="360" width="300" height="10" fill="#DC2626"/>
      <!-- Windows -->
      <rect x="270" y="346" width="25" height="10" rx="2" fill="#BAE6FD"/>
      <rect x="310" y="346" width="25" height="10" rx="2" fill="#BAE6FD"/>
      <rect x="350" y="346" width="25" height="10" rx="2" fill="#BAE6FD"/>
      <rect x="390" y="346" width="25" height="10" rx="2" fill="#BAE6FD"/>
      <rect x="430" y="346" width="25" height="10" rx="2" fill="#BAE6FD"/>
      <rect x="470" y="346" width="25" height="10" rx="2" fill="#BAE6FD"/>
      <!-- Title Card -->
      <rect x="50" y="40" width="460" height="95" rx="8" fill="#003828" fill-opacity="0.85" stroke="#D97706" stroke-width="2"/>
      <text x="70" y="75" font-family="'PT Serif', serif" font-size="22" font-weight="bold" fill="#FFFFFF">COX'S BAZAR EXPRESS (813/814)</text>
      <text x="70" y="105" font-family="'Noto Serif Bengali', serif" font-size="16" font-weight="600" fill="#FEF08A">কক্সবাজার এক্সপ্রেস • সমুদ্রের কোলে সরাসরি রেলভ্রমণ</text>
    </svg>`,
  },

  // 3. POPULAR ROUTES
  {
    category: 'STATION_PHOTO',
    filename: 'route-dhaka-ctg.svg',
    subfolder: 'routes',
    mimeType: 'image/svg+xml',
    altEn: 'Dhaka to Chattogram Premier Route',
    altBn: 'ঢাকা - চট্টগ্রাম প্রধান রুট',
    content: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 240" width="400" height="240">
      <rect width="400" height="240" fill="#065F46"/>
      <circle cx="340" cy="60" r="40" fill="#D97706" opacity="0.4"/>
      <path d="M0 160 Q100 130 200 150 T400 140 L400 240 L0 240 Z" fill="#047857"/>
      <text x="25" y="50" font-family="'PT Serif', serif" font-size="20" font-weight="bold" fill="#FFFFFF">DHAKA ⇌ CHATTOGRAM</text>
      <text x="25" y="78" font-family="'Noto Serif Bengali', serif" font-size="16" font-weight="600" fill="#FDE047">ঢাকা ⇌ চট্টগ্রাম</text>
      <text x="25" y="110" font-family="'PT Sans', sans-serif" font-size="13" fill="#E2E8F0">321 km • Suborno, Sonar Bangla, Turna</text>
      <rect x="25" y="180" width="120" height="32" rx="6" fill="#D97706"/>
      <text x="85" y="201" font-family="'PT Sans', sans-serif" font-size="12" font-weight="bold" fill="#FFFFFF" text-anchor="middle">Book from ৳405</text>
    </svg>`,
  },

  {
    category: 'STATION_PHOTO',
    filename: 'route-dhaka-coxsbazar.svg',
    subfolder: 'routes',
    mimeType: 'image/svg+xml',
    altEn: "Dhaka to Cox's Bazar Tourist Route",
    altBn: 'ঢাকা - কক্সবাজার পর্যটন রুট',
    content: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 240" width="400" height="240">
      <rect width="400" height="240" fill="#0369A1"/>
      <path d="M0 150 Q120 120 240 145 T400 135 L400 240 L0 240 Z" fill="#0284C7"/>
      <text x="25" y="50" font-family="'PT Serif', serif" font-size="20" font-weight="bold" fill="#FFFFFF">DHAKA ⇌ COX'S BAZAR</text>
      <text x="25" y="78" font-family="'Noto Serif Bengali', serif" font-size="16" font-weight="600" fill="#FDE047">ঢাকা ⇌ কক্সবাজার</text>
      <text x="25" y="110" font-family="'PT Sans', sans-serif" font-size="13" fill="#E2E8F0">535 km • Cox's Bazar, Parjatak Express</text>
      <rect x="25" y="180" width="120" height="32" rx="6" fill="#006A4E"/>
      <text x="85" y="201" font-family="'PT Sans', sans-serif" font-size="12" font-weight="bold" fill="#FFFFFF" text-anchor="middle">Book from ৳695</text>
    </svg>`,
  },

  {
    category: 'STATION_PHOTO',
    filename: 'route-dhaka-sylhet.svg',
    subfolder: 'routes',
    mimeType: 'image/svg+xml',
    altEn: 'Dhaka to Sylhet Tea Garden Route',
    altBn: 'ঢাকা - সিলেট সুরমা রুট',
    content: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 240" width="400" height="240">
      <rect width="400" height="240" fill="#15803D"/>
      <path d="M0 160 Q150 130 250 150 T400 135 L400 240 L0 240 Z" fill="#166534"/>
      <text x="25" y="50" font-family="'PT Serif', serif" font-size="20" font-weight="bold" fill="#FFFFFF">DHAKA ⇌ SYLHET</text>
      <text x="25" y="78" font-family="'Noto Serif Bengali', serif" font-size="16" font-weight="600" fill="#FDE047">ঢাকা ⇌ সিলেট</text>
      <text x="25" y="110" font-family="'PT Sans', sans-serif" font-size="13" fill="#E2E8F0">319 km • Parabat, Jayantika, Upaban</text>
      <rect x="25" y="180" width="120" height="32" rx="6" fill="#D97706"/>
      <text x="85" y="201" font-family="'PT Sans', sans-serif" font-size="12" font-weight="bold" fill="#FFFFFF" text-anchor="middle">Book from ৳375</text>
    </svg>`,
  },

  {
    category: 'STATION_PHOTO',
    filename: 'route-dhaka-rajshahi.svg',
    subfolder: 'routes',
    mimeType: 'image/svg+xml',
    altEn: 'Dhaka to Rajshahi Silk City Route',
    altBn: 'ঢাকা - রাজশাহী সিল্কসিটি রুট',
    content: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 240" width="400" height="240">
      <rect width="400" height="240" fill="#854D0E"/>
      <path d="M0 150 Q130 120 260 140 T400 130 L400 240 L0 240 Z" fill="#A16207"/>
      <text x="25" y="50" font-family="'PT Serif', serif" font-size="20" font-weight="bold" fill="#FFFFFF">DHAKA ⇌ RAJSHAHI</text>
      <text x="25" y="78" font-family="'Noto Serif Bengali', serif" font-size="16" font-weight="600" fill="#FDE047">ঢাকা ⇌ রাজশাহী</text>
      <text x="25" y="110" font-family="'PT Sans', sans-serif" font-size="13" fill="#E2E8F0">343 km • Banalata, Silkcity, Padma Express</text>
      <rect x="25" y="180" width="120" height="32" rx="6" fill="#006A4E"/>
      <text x="85" y="201" font-family="'PT Sans', sans-serif" font-size="12" font-weight="bold" fill="#FFFFFF" text-anchor="middle">Book from ৳450</text>
    </svg>`,
  },

  // 4. PAYMENT GATEWAY ICONS
  {
    category: 'PAYMENT_ICON',
    filename: 'bkash.svg',
    subfolder: 'payments',
    mimeType: 'image/svg+xml',
    altEn: 'bKash Mobile Financial Services',
    altBn: 'বিকাশ',
    content: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 50" width="120" height="50">
      <rect width="120" height="50" rx="6" fill="#FFFFFF" stroke="#E2E8F0"/>
      <!-- bKash Pink Origami Bird Shape -->
      <polygon points="25,12 36,25 28,38 20,38 20,12" fill="#E2136E"/>
      <polygon points="25,12 33,21 38,15" fill="#C20F5D"/>
      <text x="44" y="32" font-family="'PT Sans', sans-serif" font-size="18" font-weight="bold" fill="#E2136E">bKash</text>
    </svg>`,
  },

  {
    category: 'PAYMENT_ICON',
    filename: 'nagad.svg',
    subfolder: 'payments',
    mimeType: 'image/svg+xml',
    altEn: 'Nagad Post Office Digital Financial Service',
    altBn: 'নগদ',
    content: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 50" width="120" height="50">
      <rect width="120" height="50" rx="6" fill="#FFFFFF" stroke="#E2E8F0"/>
      <circle cx="28" cy="25" r="14" fill="#F7941D"/>
      <path d="M22 25 L28 17 L34 25 L28 33 Z" fill="#FFFFFF"/>
      <text x="48" y="32" font-family="'PT Sans', sans-serif" font-size="18" font-weight="bold" fill="#F7941D">nagad</text>
    </svg>`,
  },

  {
    category: 'PAYMENT_ICON',
    filename: 'rocket.svg',
    subfolder: 'payments',
    mimeType: 'image/svg+xml',
    altEn: 'DBBL Rocket',
    altBn: 'রকেট',
    content: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 50" width="120" height="50">
      <rect width="120" height="50" rx="6" fill="#FFFFFF" stroke="#E2E8F0"/>
      <circle cx="28" cy="25" r="14" fill="#8C3494"/>
      <polygon points="28,15 34,31 28,27 22,31" fill="#FFFFFF"/>
      <text x="48" y="32" font-family="'PT Sans', sans-serif" font-size="17" font-weight="bold" fill="#8C3494">rocket</text>
    </svg>`,
  },

  {
    category: 'PAYMENT_ICON',
    filename: 'upay.svg',
    subfolder: 'payments',
    mimeType: 'image/svg+xml',
    altEn: 'UCB Upay',
    altBn: 'উপায়',
    content: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 50" width="120" height="50">
      <rect width="120" height="50" rx="6" fill="#FFFFFF" stroke="#E2E8F0"/>
      <circle cx="28" cy="25" r="14" fill="#005B94"/>
      <circle cx="28" cy="25" r="7" fill="#FDCB00"/>
      <text x="48" y="32" font-family="'PT Sans', sans-serif" font-size="18" font-weight="bold" fill="#005B94">upay</text>
    </svg>`,
  },

  {
    category: 'PAYMENT_ICON',
    filename: 'visa.svg',
    subfolder: 'payments',
    mimeType: 'image/svg+xml',
    altEn: 'Visa Credit and Debit Cards',
    altBn: 'ভিসা কার্ড',
    content: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 50" width="120" height="50">
      <rect width="120" height="50" rx="6" fill="#FFFFFF" stroke="#E2E8F0"/>
      <text x="60" y="34" font-family="'PT Sans', sans-serif" font-size="24" font-weight="900" font-style="italic" fill="#1A1F71" text-anchor="middle" letter-spacing="2">VISA</text>
    </svg>`,
  },

  {
    category: 'PAYMENT_ICON',
    filename: 'mastercard.svg',
    subfolder: 'payments',
    mimeType: 'image/svg+xml',
    altEn: 'Mastercard Debit and Credit Cards',
    altBn: 'মাস্টারকার্ড',
    content: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 50" width="120" height="50">
      <rect width="120" height="50" rx="6" fill="#FFFFFF" stroke="#E2E8F0"/>
      <circle cx="50" cy="25" r="15" fill="#EB001B"/>
      <circle cx="70" cy="25" r="15" fill="#F79E1B" fill-opacity="0.85"/>
    </svg>`,
  },

  {
    category: 'PAYMENT_ICON',
    filename: 'nexus.svg',
    subfolder: 'payments',
    mimeType: 'image/svg+xml',
    altEn: 'Dutch-Bangla Bank NexusPay',
    altBn: 'নেক্সাস পে',
    content: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 50" width="120" height="50">
      <rect width="120" height="50" rx="6" fill="#FFFFFF" stroke="#E2E8F0"/>
      <text x="60" y="32" font-family="'PT Sans', sans-serif" font-size="16" font-weight="bold" fill="#008080" text-anchor="middle">NexusPay</text>
    </svg>`,
  },

  {
    category: 'PAYMENT_ICON',
    filename: 'sslcommerz.svg',
    subfolder: 'payments',
    mimeType: 'image/svg+xml',
    altEn: 'SSLCommerz Unified Payment Gateway',
    altBn: 'এসএসএল কমার্জ',
    content: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 50" width="120" height="50">
      <rect width="120" height="50" rx="6" fill="#FFFFFF" stroke="#E2E8F0"/>
      <text x="60" y="26" font-family="'PT Sans', sans-serif" font-size="12" font-weight="bold" fill="#1E293B" text-anchor="middle">SSLCOMMERZ</text>
      <text x="60" y="38" font-family="'PT Sans', sans-serif" font-size="9" fill="#006A4E" text-anchor="middle">SECURE PAYMENT</text>
    </svg>`,
  },

  // 5. TRUST BADGES
  {
    category: 'NOTICE_ATTACHMENT',
    filename: 'trust-nid.svg',
    subfolder: 'icons',
    mimeType: 'image/svg+xml',
    altEn: 'Govt Porichoy KYC Verified',
    altBn: 'পরিচয় জাতীয় পরিচয়পত্র যাচাইকৃত',
    content: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
      <circle cx="32" cy="32" r="30" fill="#E8F4EC" stroke="#006A4E" stroke-width="2"/>
      <path d="M22 32 L28 38 L42 24" fill="none" stroke="#006A4E" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>`,
  },

  {
    category: 'NOTICE_ATTACHMENT',
    filename: 'trust-zero-charge.svg',
    subfolder: 'icons',
    mimeType: 'image/svg+xml',
    altEn: '৳0 Service Charge Public Transit',
    altBn: '০ টাকা সার্ভিস চার্জ',
    content: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
      <circle cx="32" cy="32" r="30" fill="#FEF3C7" stroke="#D97706" stroke-width="2"/>
      <text x="32" y="38" font-family="'Noto Serif Bengali', serif" font-size="20" font-weight="bold" fill="#D97706" text-anchor="middle">৳০</text>
    </svg>`,
  },

  {
    category: 'NOTICE_ATTACHMENT',
    filename: 'trust-speed.svg',
    subfolder: 'icons',
    mimeType: 'image/svg+xml',
    altEn: 'Cloudflare Edge 50ms High Speed Booking',
    altBn: 'ক্লাউডফ্লেয়ার এজ ৫০মি.সে দ্রুত বুকিং',
    content: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
      <circle cx="32" cy="32" r="30" fill="#E0F2FE" stroke="#0284C7" stroke-width="2"/>
      <polygon points="36,16 22,34 32,34 28,48 44,28 34,28" fill="#F59E0B"/>
    </svg>`,
  },

  {
    category: 'NOTICE_ATTACHMENT',
    filename: 'whatsapp.svg',
    subfolder: 'icons',
    mimeType: 'image/svg+xml',
    altEn: 'Mehedi IT Solution Technical Support WhatsApp',
    altBn: 'মেহেদী আইটি সলিউশন সাপোর্ট হোয়াটসঅ্যাপ',
    content: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="32" height="32">
      <circle cx="16" cy="16" r="15" fill="#25D366"/>
      <path d="M16 6 C10.48 6 6 10.48 6 16 C6 17.9 6.53 19.68 7.45 21.2 L6.2 25.8 L10.95 24.57 C12.43 25.46 14.16 26 16 26 C21.52 26 26 21.52 26 16 C26 10.48 21.52 6 16 6 Z" fill="#FFFFFF"/>
      <path d="M13.5 10.5 C13.2 10.5 12.8 10.6 12.5 11.2 C12.2 11.8 11.2 12.8 11.2 14.8 C11.2 16.8 12.7 18.7 12.9 19 C13.1 19.3 15.8 23.4 20 25.2 C20.9 25.6 21.6 25.8 22.2 26 C23.2 26.3 24.1 26.2 24.8 26.1 C25.6 26 27.2 25.1 27.5 24.2 C27.8 23.3 27.8 22.5 27.7 22.3 C27.6 22.1 27.3 22 26.8 21.8 L24.3 20.6 C23.8 20.4 23.5 20.4 23.2 20.8 L22.2 22 C22 22.2 21.8 22.3 21.4 22.1 C21 21.9 19.8 21.5 18.4 20.2 C17.3 19.2 16.5 18 16.3 17.6 C16.1 17.2 16.3 17 16.5 16.8 L17.3 15.9 C17.5 15.7 17.6 15.5 17.7 15.2 C17.8 14.9 17.8 14.7 17.7 14.5 L16.5 11.7 C16.2 11 15.9 11.1 15.6 11.1 L14.7 11.1 C14.3 11.1 13.9 10.9 13.5 10.5 Z" fill="#25D366"/>
    </svg>`,
  },
];

export function setupMediaDirectories() {
  const targetApps = ['apps/web-pwa', 'apps/admin-console', 'apps/inspector-app'];
  
  for (const app of targetApps) {
    const baseDir = path.resolve(process.cwd(), app, 'public', 'media');
    ['branding', 'trains', 'routes', 'payments', 'icons'].forEach((sub) => {
      fs.mkdirSync(path.join(baseDir, sub), { recursive: true });
    });

    for (const item of mediaItems) {
      const filePath = path.join(baseDir, item.subfolder, item.filename);
      fs.writeFileSync(filePath, item.content, 'utf-8');
    }
  }

  console.log(`[MEDIA-INIT] Generated ${mediaItems.length} media assets into 3 apps.`);
}

export function getMediaAssetRecords() {
  return mediaItems.map((item, idx) => {
    const hash = crypto.createHash('sha256').update(item.content).digest('hex');
    const bytes = Buffer.byteLength(item.content, 'utf-8');
    return {
      id: `media_${(idx + 1).toString().padStart(4, '0')}`,
      filename: item.filename,
      r2Key: `media/${item.subfolder}/${item.filename}`,
      publicUrl: `/media/${item.subfolder}/${item.filename}`,
      mimeType: item.mimeType,
      fileSizeBytes: bytes,
      width: item.filename.includes('banner') ? 1200 : item.filename.includes('route') ? 400 : 120,
      height: item.filename.includes('banner') ? 600 : item.filename.includes('route') ? 240 : 120,
      sha256Hash: hash,
      altTextEn: item.altEn,
      altTextBn: item.altBn,
      category: item.category,
      uploadedByUserId: 'staff_superadmin_01',
      createdAt: '2026-11-30 00:00:00',
    };
  });
}

if (require.main === module) {
  setupMediaDirectories();
}
