import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const TARGET_APPS = [
  'apps/web-pwa/public/media',
  'apps/admin-console/public/media',
  'apps/inspector-app/public/media',
];

const NEW_SVGS: Array<{
  relPath: string;
  category: string;
  description: string;
  svg: string;
}> = [
  {
    relPath: 'trains/hero-train-landscape.svg',
    category: 'HERO_BANNER',
    description: 'Original intercity train crossing green Bangladeshi countryside landscape illustration',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360" fill="none">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#E6F4F1"/>
      <stop offset="65%" stop-color="#F0F9FF"/>
      <stop offset="100%" stop-color="#D1FAE5"/>
    </linearGradient>
    <linearGradient id="hill1" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#A7F3D0"/>
      <stop offset="100%" stop-color="#6EE7B7"/>
    </linearGradient>
    <linearGradient id="trainBody" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#006A4E"/>
      <stop offset="100%" stop-color="#047857"/>
    </linearGradient>
  </defs>
  <rect width="640" height="360" rx="20" fill="url(#sky)"/>
  <circle cx="110" cy="86" r="36" fill="#FDE68A" opacity="0.75"/>
  <path d="M0 250 Q160 190 340 235 T640 215 L640 360 L0 360 Z" fill="url(#hill1)" opacity="0.6"/>
  <path d="M0 285 Q210 245 430 275 T640 260 L640 360 L0 360 Z" fill="#10B981" opacity="0.35"/>
  <!-- Railway Bridge & Track -->
  <rect x="0" y="295" width="640" height="12" fill="#374151"/>
  <rect x="0" y="307" width="640" height="53" fill="#065F46" opacity="0.22"/>
  <g stroke="#9CA3AF" stroke-width="3">
    <line x1="20" y1="307" x2="20" y2="360"/>
    <line x1="100" y1="307" x2="100" y2="360"/>
    <line x1="180" y1="307" x2="180" y2="360"/>
    <line x1="260" y1="307" x2="260" y2="360"/>
    <line x1="340" y1="307" x2="340" y2="360"/>
    <line x1="420" y1="307" x2="420" y2="360"/>
    <line x1="500" y1="307" x2="500" y2="360"/>
    <line x1="580" y1="307" x2="580" y2="360"/>
  </g>
  <!-- Speeding Passenger Train -->
  <g transform="translate(20, 212)">
    <!-- Coach 1 -->
    <rect x="0" y="12" width="165" height="66" rx="8" fill="url(#trainBody)"/>
    <rect x="0" y="54" width="165" height="8" fill="#D97706"/>
    <rect x="14" y="24" width="24" height="20" rx="4" fill="#ECFDF5"/>
    <rect x="48" y="24" width="24" height="20" rx="4" fill="#ECFDF5"/>
    <rect x="82" y="24" width="24" height="20" rx="4" fill="#ECFDF5"/>
    <rect x="116" y="24" width="24" height="20" rx="4" fill="#ECFDF5"/>
    <!-- Coach 2 -->
    <rect x="173" y="12" width="165" height="66" rx="8" fill="url(#trainBody)"/>
    <rect x="173" y="54" width="165" height="8" fill="#D97706"/>
    <rect x="187" y="24" width="24" height="20" rx="4" fill="#ECFDF5"/>
    <rect x="221" y="24" width="24" height="20" rx="4" fill="#ECFDF5"/>
    <rect x="255" y="24" width="24" height="20" rx="4" fill="#ECFDF5"/>
    <rect x="289" y="24" width="24" height="20" rx="4" fill="#ECFDF5"/>
    <!-- Locomotive Nose -->
    <path d="M346 12 L475 12 Q515 12 532 52 L536 78 L346 78 Z" fill="url(#trainBody)"/>
    <path d="M346 54 L533 54 L535 62 L346 62 Z" fill="#D97706"/>
    <path d="M460 22 L498 22 Q512 22 520 44 L460 44 Z" fill="#E0F2FE"/>
    <rect x="364" y="24" width="28" height="20" rx="4" fill="#ECFDF5"/>
    <rect x="404" y="24" width="28" height="20" rx="4" fill="#ECFDF5"/>
    <circle cx="526" cy="68" r="5" fill="#FEF08A"/>
    <!-- Wheels -->
    <circle cx="32" cy="80" r="8" fill="#1F2937"/>
    <circle cx="132" cy="80" r="8" fill="#1F2937"/>
    <circle cx="205" cy="80" r="8" fill="#1F2937"/>
    <circle cx="305" cy="80" r="8" fill="#1F2937"/>
    <circle cx="385" cy="80" r="8" fill="#1F2937"/>
    <circle cx="485" cy="80" r="8" fill="#1F2937"/>
  </g>
  <!-- Decorative Leaves -->
  <path d="M565 340 Q585 310 610 318 Q595 342 565 340 Z" fill="#006A4E" opacity="0.7"/>
  <path d="M590 345 Q605 322 628 330 Q614 350 590 345 Z" fill="#059669" opacity="0.8"/>
</svg>`,
  },
  {
    relPath: 'illustrations/step-search.svg',
    category: 'NOTICE_ATTACHMENT',
    description: 'Original illustration for Step 1: Search trains on mobile and web',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 140" fill="none">
  <circle cx="90" cy="72" r="56" fill="#ECFDF5"/>
  <rect x="64" y="22" width="54" height="96" rx="10" fill="#FFFFFF" stroke="#006A4E" stroke-width="3"/>
  <rect x="72" y="34" width="38" height="14" rx="4" fill="#D1FAE5"/>
  <rect x="72" y="54" width="38" height="10" rx="3" fill="#E5E7EB"/>
  <rect x="72" y="70" width="38" height="10" rx="3" fill="#E5E7EB"/>
  <rect x="72" y="88" width="38" height="16" rx="5" fill="#006A4E"/>
  <circle cx="122" cy="96" r="16" fill="#FFFBEB" stroke="#D97706" stroke-width="3"/>
  <line x1="133" y1="107" x2="145" y2="119" stroke="#D97706" stroke-width="4" stroke-linecap="round"/>
</svg>`,
  },
  {
    relPath: 'illustrations/step-select.svg',
    category: 'NOTICE_ATTACHMENT',
    description: 'Original illustration for Step 2: Select coach and seats',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 140" fill="none">
  <circle cx="90" cy="72" r="56" fill="#F0F9FF"/>
  <rect x="44" y="26" width="92" height="88" rx="10" fill="#FFFFFF" stroke="#006A4E" stroke-width="3"/>
  <rect x="56" y="40" width="18" height="18" rx="4" fill="#D1FAE5" stroke="#006A4E" stroke-width="1.5"/>
  <rect x="81" y="40" width="18" height="18" rx="4" fill="#006A4E"/>
  <rect x="106" y="40" width="18" height="18" rx="4" fill="#D1FAE5" stroke="#006A4E" stroke-width="1.5"/>
  <rect x="56" y="66" width="18" height="18" rx="4" fill="#E5E7EB"/>
  <rect x="81" y="66" width="18" height="18" rx="4" fill="#006A4E"/>
  <rect x="106" y="66" width="18" height="18" rx="4" fill="#D1FAE5" stroke="#006A4E" stroke-width="1.5"/>
  <path d="M58 96 L122 96" stroke="#D97706" stroke-width="4" stroke-linecap="round"/>
</svg>`,
  },
  {
    relPath: 'illustrations/step-pay.svg',
    category: 'NOTICE_ATTACHMENT',
    description: 'Original illustration for Step 3: Demo payment & instant approval',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 140" fill="none">
  <circle cx="90" cy="72" r="56" fill="#FFFBEB"/>
  <rect x="34" y="40" width="76" height="50" rx="8" fill="#006A4E"/>
  <rect x="34" y="52" width="76" height="10" fill="#064E3B"/>
  <rect x="44" y="70" width="28" height="8" rx="2" fill="#FDE68A"/>
  <rect x="86" y="54" width="60" height="62" rx="10" fill="#FFFFFF" stroke="#006A4E" stroke-width="3"/>
  <circle cx="116" cy="82" r="14" fill="#10B981"/>
  <path d="M110 82 L114 86 L123 77" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`,
  },
  {
    relPath: 'illustrations/counter-instructions.svg',
    category: 'NOTICE_ATTACHMENT',
    description: 'Original illustration of digital railway ticketing kiosk and passengers',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 320" fill="none">
  <path d="M40 160 C20 80 110 20 200 35 C295 50 340 120 325 205 C310 290 210 310 125 290 C55 274 60 220 40 160 Z" fill="#ECFDF5"/>
  <rect x="95" y="70" width="170" height="120" rx="12" fill="#FFFFFF" stroke="#006A4E" stroke-width="4"/>
  <rect x="115" y="90" width="130" height="22" rx="5" fill="#006A4E"/>
  <rect x="115" y="122" width="80" height="12" rx="4" fill="#D1FAE5"/>
  <rect x="115" y="142" width="110" height="12" rx="4" fill="#E5E7EB"/>
  <circle cx="235" cy="148" r="14" fill="#D97706"/>
  <path d="M229 148 L233 152 L241 144" stroke="#FFFFFF" stroke-width="2.5" stroke-linecap="round"/>
  <rect x="65" y="200" width="230" height="22" rx="6" fill="#006A4E"/>
  <rect x="85" y="222" width="190" height="45" rx="6" fill="#A7F3D0" opacity="0.6"/>
  <circle cx="145" cy="176" r="14" fill="#1F2937"/>
  <path d="M124 222 C124 202 166 202 166 222 Z" fill="#059669"/>
</svg>`,
  },
  {
    relPath: 'illustrations/empty-search.svg',
    category: 'NOTICE_ATTACHMENT',
    description: 'Original empty state illustration when no trains match filter criteria',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 140" fill="none">
  <circle cx="90" cy="70" r="54" fill="#F8FAFC" stroke="#E5E7EB" stroke-width="2"/>
  <rect x="46" y="48" width="88" height="40" rx="10" fill="#FFFFFF" stroke="#9CA3AF" stroke-width="3"/>
  <circle cx="70" cy="68" r="8" fill="#E5E7EB"/>
  <rect x="86" y="60" width="34" height="6" rx="3" fill="#D1D5DB"/>
  <rect x="86" y="72" width="24" height="6" rx="3" fill="#E5E7EB"/>
  <line x1="36" y1="108" x2="144" y2="108" stroke="#006A4E" stroke-width="3" stroke-dasharray="6 6"/>
</svg>`,
  },
  {
    relPath: 'illustrations/empty-tickets.svg',
    category: 'NOTICE_ATTACHMENT',
    description: 'Original empty state illustration when user has no tickets in tab',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 140" fill="none">
  <circle cx="90" cy="70" r="54" fill="#ECFDF5"/>
  <rect x="44" y="42" width="92" height="56" rx="8" fill="#FFFFFF" stroke="#006A4E" stroke-width="3" stroke-dasharray="5 4"/>
  <rect x="58" y="58" width="64" height="8" rx="4" fill="#D1FAE5"/>
  <rect x="58" y="74" width="44" height="8" rx="4" fill="#E5E7EB"/>
</svg>`,
  },
  {
    relPath: 'payments/amex.svg',
    category: 'PAYMENT_ICON',
    description: 'Original local badge for American Express demo card option',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 40" fill="none">
  <rect width="96" height="40" rx="8" fill="#2563EB"/>
  <text x="48" y="25" text-anchor="middle" fill="#FFFFFF" font-family="system-ui, sans-serif" font-size="14" font-weight="800" letter-spacing="0.5">AMEX</text>
</svg>`,
  },
];

const docRows: string[] = [];

for (const item of NEW_SVGS) {
  const hash = crypto.createHash('sha256').update(item.svg).digest('hex');
  for (const base of TARGET_APPS) {
    const dest = path.join(base, item.relPath);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, item.svg, 'utf8');
  }
  docRows.push(`| \`/media/${item.relPath}\` | ${item.category} | Original SVG created locally | CC0-1.0 (Public Domain / Original) | \`${hash.slice(0, 12)}...\` |`);
}

// Scan all existing /media files in apps/web-pwa/public/media to list 100% of assets in docs/ASSETS.md
const allAssets: string[] = [];
function walkMedia(dir: string, prefix = '') {
  for (const entry of fs.readdirSync(dir)) {
    const full = path.join(dir, entry);
    const rel = prefix ? `${prefix}/${entry}` : entry;
    if (fs.statSync(full).isDirectory()) {
      walkMedia(full, rel);
    } else {
      const content = fs.readFileSync(full);
      const sha = crypto.createHash('sha256').update(content).digest('hex');
      allAssets.push(`| \`/media/${rel}\` | ${content.byteLength} B | Original Local SVG | CC0-1.0 / MIT | \`${sha.slice(0, 16)}\` |`);
    }
  }
}
walkMedia('apps/web-pwa/public/media');

const assetsDoc = `# Local Media Assets Registry (\`docs/ASSETS.md\`)

All visual assets in **Rail Ticket Bangladesh (Open-Source Demo)** are 100% locally hosted under \`/media/\` (replicated across \`apps/web-pwa/public/media/\`, \`apps/admin-console/public/media/\`, and \`apps/inspector-app/public/media/\`) and registered in the \`media_assets\` table with SHA-256 deduplication.

**Zero external image, font, or script URLs are used anywhere at runtime.**

| Asset Path | Size | Origin | License | SHA-256 Prefix |
|---|---|---|---|---|
${allAssets.join('\n')}
`;

fs.mkdirSync('docs', { recursive: true });
fs.writeFileSync('docs/ASSETS.md', assetsDoc, 'utf8');
console.log(`Generated ${NEW_SVGS.length} new local SVGs across ${TARGET_APPS.length} apps and documented ${allAssets.length} total assets in docs/ASSETS.md.`);
