# Homepage Design & Architecture Specification (`docs/HOMEPAGE_SPEC.md`)

**Source of Truth:** `design-references/eticket-reference.jpg` (layout, structure, spacing, color logic, and information architecture) combined with **Phase 4 Non-Negotiable Rules** (Bangla-first default, 100% local `/media/` assets, Open-Source Demo branding & disclaimer, zero external URLs, zero internal/technical terminology).

---

## 1. Design Tokens & Color Palette

| Token | Hex Value | Usage |
|---|---|---|
| `--color-primary` | `#006A4E` | Primary buttons, table headers, active nav underline, arrow bullets, footer top border |
| `--color-primary-hover` | `#00523C` | Button hover / focus states |
| `--color-primary-muted` | `#8FB3A4` | Disabled/incomplete search button state (matching reference muted sage) |
| `--color-accent-amber` | `#D97706` | Notice ticker accent, warning badges, demo banner highlights |
| `--color-brand-gold` | `#B45309` | Brand title accent in header/footer |
| `--color-bg-page` | `#FFFFFF` | Main homepage canvas (matching reference) |
| `--color-bg-subtle` | `#F8FAFC` | Utility bar, alternating table rows, secondary cards |
| `--color-hero-grad-start` | `#E6F4F1` | Hero banner SVG backdrop start |
| `--color-hero-grad-end` | `#F0F9FF` | Hero banner SVG backdrop end |
| `--color-text-primary` | `#1F2937` | Headings, body copy, table cells |
| `--color-text-secondary` | `#4B5563` | Subtitles, step descriptions, instructional bullets |
| `--color-border` | `#E5E7EB` | Card borders, input borders, section dividers |

---

## 2. Typography & Language Rules

- **Default Language:** Bangla (`bn`) on first load, persisted in `localStorage` (`rail_bd_lang`), switchable anytime via `বাংলা | EN`.
- **Font Stack:** `'Noto Serif Bengali', 'Inter', system-ui, sans-serif` (bundled locally — zero Google Fonts CDN requests).
- **Minimum Body Font Size:** `16px` (`1rem`) on both mobile and desktop.
- **Responsive Type Scale:**
  - H1 / Banner Headline: `24px–32px` (`1.5rem–2rem`), weight `700`
  - H2 / Section Headings: `22px–26px` (`1.375rem–1.625rem`), weight `700`
  - H3 / Step Titles: `18px–20px` (`1.125rem–1.25rem`), weight `700`
  - Body / Instructions / Table: `16px` (`1rem`), line-height `1.6`
  - Utility / Metadata: `14px` (`0.875rem`) minimum for secondary captions

---

## 3. Breakpoints & Spacing Scale

- **Tested Viewports:** `1440px` (Desktop Wide), `1024px` (Laptop / Small Desktop), `768px` (Tablet), `390px` (Mobile).
- **Container Max Width:** `1200px` centered with `16px` (`px-4`) mobile padding and `24px–32px` (`px-6 lg:px-8`) desktop padding.
- **Section Vertical Spacing:** `40px–56px` (`py-10 md:py-14`) between major blocks, separated by `1px solid #E5E7EB` hairlines where shown in the reference.

---

## 4. Header & Navigation Structure

### 4.1 Top Utility Bar (`36px` height, `#F8FAFC`, `1px solid #E5E7EB` bottom border)
- **Left:** Helpline (`হেল্পলাইন: ০১৭৮৮-৩২৬৩৩৩ (ডেমো)` / `Helpline: 01788326333 (Demo)`) + Quick link to `নোটিশ` / `Notice`.
- **Right:** Persistent `বাংলা | EN` toggle + `লগইন` / `Login` & `নিবন্ধন` / `Register` (or authenticated Citizen/Staff badge + `আমার টিকিট` / `My Tickets`).

### 4.2 Main Navigation Bar (`72px` height, `#FFFFFF`, subtle shadow / border)
- **Left (Brand Lockup):**
  - Original local SVG emblem (`/media/branding/rail-demo-emblem.svg`, `44x44px`)
  - Title: `রেল টিকিট বাংলাদেশ` / `Rail Ticket Bangladesh`
  - Subtitle: `ওপেন-সোর্স ডেমো` / `Open-Source Demo` *(replaces all "Official" phrasing)*
- **Right (Nav Items in exact functional order, active item has `2px solid #006A4E` bottom underline):**
  1. `হোম` / `Home` (`/`)
  2. `ট্রেন খুঁজুন` / `Train Search` (`/search`)
  3. `আমার টিকিট` / `My Tickets` (`/dashboard`)
  4. `টিকিট যাচাই` / `Verify Ticket` (`/verify`)
  5. `রিফান্ড` / `Refund` (`/refund`)
  6. `নোটিশ` / `Notice` (`/notices`)
  7. `সহায়তা / FAQ` / `Help / FAQ` (`/help`)
  8. `যোগাযোগ` / `Contact` (`/contact`)
- **Mobile (`390px`):** Hamburger menu toggle opening full accessible slide-down drawer containing all nav items + utility links.

---

## 5. Section-by-Section Layout (Exact Reference Order)

### Section 1: Notice Ticker Strip
- Full-width slim bar (`#FFFBEB`, `1px solid #FDE68A` bottom border) with pause-on-hover marquee displaying operational notices in Bangla/English (neutral official wording only).

### Section 2: Hero — 2-Column Search & Illustration Grid
- **Desktop (`1024px+`):** 12-column grid (`5 cols` Search Form left | `7 cols` Hero Banner right), `gap-8`.
- **Mobile/Tablet (`390px–768px`):** Stacked vertically (Search Card first, Banner below).
- **Left — Search Form Card:**
  - Field 1: **হতে (From)** — Searchable station combobox (Bangla + English, keyboard accessible)
  - **Swap Stations Button (`⇄`)** between From & To
  - Field 2: **গন্তব্য (To)** — Searchable station combobox (Bangla + English)
  - Field 3: **যাত্রার তারিখ (Date of Journey)** — Calendar picker constrained to Today through Today + 10 days (past & day 11+ blocked)
  - Field 4: **ক্লাস নির্বাচন (Choose Class)** — Searchable/accessible class selector (`AC_B`, `AC_S`, `SNIGDHA`, `F_BERTH`, `F_SEAT`, `F_CHAIR`, `S_CHAIR`, `SHOVON`, `SHULOV`)
  - Submit Button: **ট্রেন খুঁজুন / SEARCH TRAINS** (full width, `#006A4E` active / `#8FB3A4` when incomplete)
  - Persists last search in `localStorage` (`rail_bd_last_search`).
- **Right — Hero Illustration Banner (`rounded-2xl`, `min-h-[300px]`):**
  - Original local SVG illustration (`/media/trains/hero-train-landscape.svg`) of an intercity train crossing green Bangladeshi countryside.
  - Top-right overlay: `"অনলাইন পেমেন্টে সহজেই টিকিট কিনুন"` / `"Easy purchase of tickets using online payment method"` + compact row of original local payment badge SVGs.

### Section 3: 3-Step Purchase Guide (`Search` • `Select` • `Pay`)
- 3-column grid (`grid-cols-1 md:grid-cols-3 gap-8`), centered/left-aligned clean layout:
  1. **খুঁজুন / Search** (`/media/illustrations/step-search.svg`) — Choose origin, destination, journey date and search for trains.
  2. **নির্বাচন করুন / Select** (`/media/illustrations/step-select.svg`) — Select your desired trip and choose your seats.
  3. **পরিশোধ করুন / Pay** (`/media/illustrations/step-pay.svg`) — Pay for tickets via Demo Cards or Mobile Financial Services.

### Section 4: Instructions to Purchase Tickets & Seat Type Guide
- 2-column split (`5 cols` Illustration left | `7 cols` Instructions & Table right):
  - **Left:** Original local SVG (`/media/illustrations/counter-instructions.svg`) showing passengers at a digital ticket counter.
  - **Right:** Heading `"টিকিট ক্রয়ের নির্দেশাবলী"` / `"Instructions to Purchase Tickets"` + 7 bullet items with circular `#006A4E` arrow icons (`➔`), followed by the **Seat Type Guide** table:
    - Columns: `Seat Type` (`আসনের ধরন`) | `Description` (`বিবরণ`)
    - Header background `#006A4E`, white text; rows for `AC-B`, `AC-S`, `Snigdha`, `F-Berth`, `F-Seat`, `F-Chair`, `S-Chair`, `Shovan`, `Shulov` + interactive Class Preview trigger.

### Section 5: Popular Routes & Helpline Quick Strip
- 4 quick-fill route cards (Dhaka ➔ Chattogram, Dhaka ➔ Cox's Bazar, Dhaka ➔ Sylhet, Dhaka ➔ Rajshahi) that populate the search form and navigate to `/search`, plus Helpline (`01788326333 Demo`) & Rules quick links.

### Section 6: Payment Partners Strip
- Full-width light strip with top border `#E5E7EB`, centered row of original local SVG badges: `bKash`, `Nagad`, `Rocket`, `Upay`, `Visa`, `Mastercard`, `Amex`, `DBBL Nexus`.

### Section 7: Disclaimer & Footer
- **Persistent Demo Disclaimer Banner:**
  `"ওপেন-সোর্স ডেমো প্রকল্প — প্রকৃত টিকিট বা লেনদেন নয় / Open-source demo — not a real ticket or transaction."`
- **Footer Columns (`border-t-2 border-[#006A4E]`):**
  - **Left:** Technical Attribution — `Developed & Maintained by Mehedi IT Solution` (`https://mehediit.com`) + Support WhatsApp `01788326333` (`https://wa.me/8801788326333`)
  - **Center:** `Terms & Conditions` | `Privacy Policy` | `Help / FAQ` | `Verify Ticket`
  - **Right:** Original local emblem + `Rail Ticket Bangladesh` + `Open-Source Demo`

---

## 6. JS & Performance Budget
- Route-level code splitting via `React.lazy` + `Suspense` (Home, Search, Seats, Passenger, Payment, Ticket, Dashboard, Verify, Refund, Notices, Help, Contact).
- Initial Home bundle target: `< 160 KB` gzipped, LCP `< 2.5 s` on throttled 4G, zero external network requests.
