import React, { createContext, useContext, useState, useEffect } from 'react';

export type Language = 'bn' | 'en';

interface I18nContextType {
  lang: Language;
  setLang: (lang: Language) => void;
  toggleLang: () => void;
  t: (key: string) => string;
  formatNum: (val: number | string) => string;
  formatBdt: (amount: number) => string;
}

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

export function toBanglaDigits(input: number | string): string {
  return String(input).replace(/\d/g, (d) => BN_DIGITS[Number(d)]);
}

const translations: Record<Language, Record<string, string>> = {
  bn: {
    app_title: 'রেল টিকিট বাংলাদেশ',
    demo_subtitle: 'ওপেন-সোর্স ডেমো',
    disclaimer_banner: 'ওপেন-সোর্স ডেমো প্রকল্প — প্রকৃত টিকিট বা লেনদেন নয়',
    helpline_label: 'হেল্পলাইন: ০১৭৮৮-৩২৬৩৩৩ (ডেমো)',
    nav_home: 'হোম',
    nav_search: 'ট্রেন খুঁজুন',
    nav_tickets: 'আমার টিকিট',
    nav_verify: 'টিকিট যাচাই',
    nav_refund: 'রিফান্ড',
    nav_notices: 'নোটিশ',
    nav_help: 'সহায়তা / FAQ',
    nav_contact: 'যোগাযোগ',
    nav_login: 'লগইন',
    nav_register: 'নিবন্ধন',
    nav_inbox: 'ডেমো ইনবক্স',
    nav_profile: 'প্রোফাইল',
    hero_banner_title: 'অনলাইন পেমেন্টে সহজেই টিকিট ক্রয় করুন',
    from_station: 'হতে (From)',
    to_station: 'গন্তব্য (To)',
    from_placeholder: 'প্রারম্ভিক স্টেশন লিখুন...',
    to_placeholder: 'গন্তব্য স্টেশন লিখুন...',
    travel_date: 'যাত্রার তারিখ',
    class_choice: 'ক্লাস নির্বাচন',
    choose_class_placeholder: 'একটি ক্লাস বেছে নিন',
    search_trains_btn: 'ট্রেন খুঁজুন',
    swap_stations: 'স্টেশন অদলবদল করুন',
    notice_ticker: 'যাত্রার ১০ দিন আগে পর্যন্ত অনলাইনে টিকিট কাটা যায় • একজন যাত্রী সর্বোচ্চ ৪টি আসন বুক করতে পারবেন • ডেমো পরিবেশে কোনো প্রকৃত অর্থ কাটা হয় না',
    step_search_title: 'খুঁজুন',
    step_search_desc: 'আপনার প্রারম্ভিক স্টেশন, গন্তব্য এবং যাত্রার তারিখ নির্বাচন করে ট্রেন খুঁজুন',
    step_select_title: 'নির্বাচন করুন',
    step_select_desc: 'পছন্দের ট্রেন ও কোচ বেছে নিয়ে আপনার আসন নির্বাচন করুন',
    step_pay_title: 'পরিশোধ করুন',
    step_pay_desc: 'ডেমো ডেবিট/ক্রেডিট কার্ড বা মোবাইল ব্যাংকিংয়ের মাধ্যমে মূল্য পরিশোধ করুন',
    instructions_title: 'টিকিট ক্রয়ের নির্দেশাবলী',
    seat_guide_title: 'আসনের ধরন নির্দেশিকা (টিকিট কাটার আগে দেখে নিন):',
    seat_type_col: 'আসনের ধরন',
    seat_desc_col: 'বিবরণ',
    popular_routes: 'জনপ্রিয় আন্তঃনগর রুটসমূহ',
    btn_select_seats: 'আসন নির্বাচন করুন',
    btn_book_now: 'বুক করুন',
    btn_proceed_passengers: 'যাত্রীর তথ্যে যান',
    btn_proceed_payment: 'রিভিউ ও পেমেন্টে যান',
    btn_pay_now: 'ডেমো পেমেন্ট করুন',
    btn_download_ticket: 'পিডিএফ ডাউনলোড',
    btn_view_qr: 'লাইভ কিউআর',
    seat_available: 'খালি আছে',
    seat_selected: 'নির্বাচিত',
    seat_held: 'সাময়িক সংরক্ষিত',
    seat_booked: 'বুক করা',
    seat_cooldown: 'অনুপলব্ধ',
    legend: 'আসন নির্দেশিকা',
    nid_verification_title: 'যাত্রীর তথ্য ও কোটা যাচাই',
    nid_verification_desc: 'যাত্রী ১ আপনার যাচাইকৃত অ্যাকাউন্ট থেকে স্বয়ংক্রিয়ভাবে সংযুক্ত। অতিরিক্ত আসনের তথ্য যোগ করুন।',
    nid_number: 'জাতীয় পরিচয়পত্র বা জন্মনিবন্ধন নম্বর',
    dob: 'জন্ম তারিখ',
    full_name: 'পূর্ণ নাম',
    mobile: 'মোবাইল নম্বর',
    payment_title: 'রিভিউ ও ডেমো পেমেন্ট',
    fare_breakdown: 'ভাড়া ও চার্জের বিবরণ',
    base_fare: 'মূল ভাড়া',
    vat: 'ভ্যাট (১৫%)',
    bedding_charge: 'বেডিং চার্জ (৳৫০)',
    service_fee: 'অনলাইন সার্ভিস চার্জ',
    total_payable: 'সর্বমোট প্রদেয়',
    confirmed_title: 'ডিজিটাল বোর্ডিং পাস (ওপেন-সোর্স ডেমো)',
    qr_refresh_notice: 'স্ক্রিনশট রোধ করতে প্রতি ৩০ সেকেন্ডে নতুন নিরাপত্তা কিউআর তৈরি হয়।',
    pnr_label: 'পিএনআর নম্বর',
    status_confirmed: 'নিশ্চিত হয়েছে',
    status_refunded: 'স্বয়ংক্রিয় রিফান্ড সম্পন্ন',
    status_cancelled: 'বাতিল ও রিফান্ডকৃত',
    seat_taken_msg: 'এই আসনটি এইমাত্র বুক হয়েছে',
    processing_msg: 'অনুগ্রহ করে অপেক্ষা করুন, আপনার অনুরোধ প্রক্রিয়াধীন',
    demo_no_charge: 'DEMO — কোনো প্রকৃত অর্থ কাটা হবে না',
    setup_title: 'সার্ভার কনফিগার করুন',
    setup_subtitle: 'ডেস্কটপ এপ্লিকেশনের জন্য রেল টিকেট বাংলাদেশ এপিআই সার্ভার ঠিকানাটি donnent',
    setup_server_label: 'এপিআই সার্ভার ঠিকানা',
    setup_server_hint: 'উদাহরণ: http://192.168.1.50:8787/api',
    setup_checking: 'সংযোগ পরীক্ষা করছে...',
    setup_connected: 'সার্ভারে সফলভাবে সংযোগ স্থাপন করা হয়েছে',
    setup_save_btn: 'সেভ করুন ও চালিয়ে যান',
    setup_skip_btn: 'অবহেলা করুন',
    setup_checking_btn: 'পরীক্ষা করছে...',
    setup_default: 'ডিফল্ট সার্ভার',
  },
  en: {
    app_title: 'Rail Ticket Bangladesh',
    demo_subtitle: 'Open-Source Demo',
    disclaimer_banner: 'Open-source demo — not a real ticket or transaction.',
    helpline_label: 'Helpline: 01788326333 (Demo)',
    nav_home: 'Home',
    nav_search: 'Train Search',
    nav_tickets: 'My Tickets',
    nav_verify: 'Verify Ticket',
    nav_refund: 'Refund',
    nav_notices: 'Notice',
    nav_help: 'Help / FAQ',
    nav_contact: 'Contact',
    nav_login: 'Login',
    nav_register: 'Register',
    nav_inbox: 'Demo Inbox',
    nav_profile: 'Profile',
    hero_banner_title: 'Easy purchase of tickets using online payment method',
    from_station: 'From',
    to_station: 'To',
    from_placeholder: 'Type or choose origin station...',
    to_placeholder: 'Type or choose destination...',
    travel_date: 'Date of Journey',
    class_choice: 'Choose Class',
    choose_class_placeholder: 'Choose a Class',
    search_trains_btn: 'SEARCH TRAINS',
    swap_stations: 'Swap Origin & Destination',
    notice_ticker: 'Advance tickets available up to 10 days • Maximum 4 seats per citizen account • Zero real money charged in this open-source demo',
    step_search_title: 'Search',
    step_search_desc: 'Choose your origin, destination, journey dates and search for trains',
    step_select_title: 'Select',
    step_select_desc: 'Select your desired trip and choose your seats',
    step_pay_title: 'Pay',
    step_pay_desc: 'Pay for the tickets via Demo Debit / Credit Cards or MFS',
    instructions_title: 'Instructions to Purchase Tickets',
    seat_guide_title: 'Seat Type Guide (for better understanding before purchase):',
    seat_type_col: 'Seat Type',
    seat_desc_col: 'Description',
    popular_routes: 'Popular Intercity Routes',
    btn_select_seats: 'Select Seats',
    btn_book_now: 'Book Now',
    btn_proceed_passengers: 'Continue to Passenger Details',
    btn_proceed_payment: 'Continue to Review & Pay',
    btn_pay_now: 'Proceed to Demo Payment',
    btn_download_ticket: 'Download Signed PDF',
    btn_view_qr: 'Live Rotating QR',
    seat_available: 'Available',
    seat_selected: 'Selected',
    seat_held: 'Held',
    seat_booked: 'Booked',
    seat_cooldown: 'Unavailable',
    legend: 'Seat Map Legend',
    nid_verification_title: 'Passenger Details & Quota',
    nid_verification_desc: 'Passenger 1 is locked from your verified account. Add co-passenger details for additional seats.',
    nid_number: 'NID or Birth Certificate Number',
    dob: 'Date of Birth (YYYY-MM-DD)',
    full_name: 'Full Name',
    mobile: 'Mobile Number',
    payment_title: 'Review & Demo Payment',
    fare_breakdown: 'Fare & Charges Summary',
    base_fare: 'Base Train Fare',
    vat: 'VAT (15%)',
    bedding_charge: 'Bedding Charge (৳50)',
    service_fee: 'Online Service Charge',
    total_payable: 'Total Payable Amount',
    confirmed_title: 'Digital Boarding Pass (Open-Source Demo)',
    qr_refresh_notice: 'Dynamic security QR updates every 30s to prevent screenshot reuse.',
    pnr_label: 'PNR Code',
    status_confirmed: 'Confirmed',
    status_refunded: 'Auto-Refunded',
    status_cancelled: 'Cancelled & Refunded',
    seat_taken_msg: 'এই আসনটি এইমাত্র বুক হয়েছে / This seat was just booked',
    processing_msg: 'Please wait, your request is being processed',
    demo_no_charge: 'DEMO — No real money will be charged',
    setup_title: 'Configure Server',
    setup_subtitle: 'Set the Rail Ticket Bangladesh API server address for this desktop app',
    setup_server_label: 'API Server Address',
    setup_server_hint: 'Example: http://192.168.1.50:8787/api',
    setup_checking: 'Checking connection...',
    setup_connected: 'Successfully connected to server',
    setup_save_btn: 'Save & Continue',
    setup_skip_btn: 'Skip',
    setup_checking_btn: 'Checking...',
    setup_default: 'Default server',
  },
};

const I18nContext = createContext<I18nContextType>({
  lang: 'bn',
  setLang: () => {},
  toggleLang: () => {},
  t: (k) => k,
  formatNum: (v) => String(v),
  formatBdt: (a) => `৳${a}`,
});

export const I18nProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLangState] = useState<Language>(() => {
    const saved = localStorage.getItem('rail_bd_lang');
    return saved === 'en' ? 'en' : 'bn';
  });

  useEffect(() => {
    localStorage.setItem('rail_bd_lang', lang);
    document.documentElement.lang = lang;
  }, [lang]);

  const setLang = (newLang: Language) => setLangState(newLang);
  const toggleLang = () => setLangState((prev) => (prev === 'en' ? 'bn' : 'en'));
  const t = (key: string) => translations[lang][key] || key;
  const formatNum = (val: number | string) => (lang === 'bn' ? toBanglaDigits(val) : String(val));
  const formatBdt = (amount: number) => `৳${formatNum(amount.toLocaleString('en-US'))}`;

  return (
    <I18nContext.Provider value={{ lang, setLang, toggleLang, t, formatNum, formatBdt }}>
      {children}
    </I18nContext.Provider>
  );
};

export const useI18n = () => useContext(I18nContext);
