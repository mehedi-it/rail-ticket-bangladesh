/**
 * BANGLADESH RAILWAY OFFICIAL TICKETING RULES ENGINE
 * Centralized business logic enforced across Edge API, Durable Objects, and Client Apps.
 */

export interface FareCalculationParams {
  baseFare: number;
  coachClass: string;
  passengerType: 'ADULT' | 'CHILD' | 'SENIOR' | 'INFANT';
  includeBedding?: boolean;
}

export interface FareBreakdown {
  baseFare: number;
  adjustedBaseFare: number;
  vatRate: number;
  vatAmount: number;
  beddingCharge: number;
  serviceCharge: number;
  totalFare: number;
  discountApplied: number;
  notes: string[];
}

export interface RefundCalculationParams {
  totalPaid: number;
  departureTime: string | Date;
  requestTime?: string | Date;
  isInternational?: boolean;
  isLateWebhookRaceLoser?: boolean;
}

export interface RefundBreakdown {
  totalPaid: number;
  deductionPercentage: number;
  deductionAmount: number;
  refundAmount: number;
  isRefundable: boolean;
  reasonEn: string;
  reasonBn: string;
}

export const ADVANCE_BOOKING_DAYS_LIMIT = 10;
export const MAX_SEATS_PER_TRANSACTION = 4;
export const HOLD_DURATION_MS = 5 * 60 * 1000; // 5 minutes
export const COOLDOWN_DURATION_MS = 15 * 60 * 1000; // 15 minutes anti-scalper cooldown
export const ONLINE_SERVICE_CHARGE_BDT = 0; // Free Open-Source Public Service
export const BEDDING_CHARGE_BDT = 50;

/**
 * 1. 10-Day Advance Booking Window Validation
 */
export function validateAdvanceBookingWindow(
  journeyDateStr: string,
  referenceDate: Date = new Date()
): { isValid: boolean; errorEn?: string; errorBn?: string } {
  const journeyDate = new Date(journeyDateStr);
  const today = new Date(referenceDate);
  today.setHours(0, 0, 0, 0);

  const targetDate = new Date(journeyDate);
  targetDate.setHours(0, 0, 0, 0);

  const diffTime = targetDate.getTime() - today.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

  if (diffDays < 0) {
    return {
      isValid: false,
      errorEn: 'Cannot book tickets for past dates.',
      errorBn: 'অতীতের কোনো তারিখের জন্য টিকিট বুকিং সম্ভব নয়।',
    };
  }

  if (diffDays > ADVANCE_BOOKING_DAYS_LIMIT) {
    return {
      isValid: false,
      errorEn: `Tickets can only be booked up to ${ADVANCE_BOOKING_DAYS_LIMIT} days in advance as per Bangladesh Railway policy.`,
      errorBn: `বাংলাদেশ রেলওয়ের নিয়ম অনুযায়ী সর্বোচ্চ ${ADVANCE_BOOKING_DAYS_LIMIT} দিন অগ্রিম টিকিট কাটা যায়।`,
    };
  }

  return { isValid: true };
}

/**
 * 2. Max 4 Seats per Transaction / Train Rule
 */
export function validateSeatBookingQuota(
  currentSeatsInBooking: number,
  additionalSeatsRequested: number
): { isAllowed: boolean; errorEn?: string; errorBn?: string } {
  const total = currentSeatsInBooking + additionalSeatsRequested;
  if (total > MAX_SEATS_PER_TRANSACTION) {
    return {
      isAllowed: false,
      errorEn: `Maximum ${MAX_SEATS_PER_TRANSACTION} tickets allowed per citizen account per transaction.`,
      errorBn: `প্রতিটি নাগরিক অ্যাকাউন্ট থেকে সর্বোচ্চ ${MAX_SEATS_PER_TRANSACTION}টি টিকিট বুকিং করা যাবে।`,
    };
  }
  return { isAllowed: true };
}

/**
 * 3. Fare, 15% VAT, Bedding, Child & Senior Discount Calculator
 */
export function calculatePassengerFare(params: FareCalculationParams): FareBreakdown {
  const { baseFare, coachClass, passengerType, includeBedding } = params;
  const upperClass = coachClass.toUpperCase();

  // Infant under 3 years: Free, no seat
  if (passengerType === 'INFANT') {
    return {
      baseFare,
      adjustedBaseFare: 0,
      vatRate: 0,
      vatAmount: 0,
      beddingCharge: 0,
      serviceCharge: 0,
      totalFare: 0,
      discountApplied: baseFare,
      notes: ['Infant under 3 years travels free (no seat allocated)'],
    };
  }

  let adjustedBaseFare = baseFare;
  const notes: string[] = [];

  // Child (3–12 years): 66% of base fare (rounded up to nearest ৳5)
  if (passengerType === 'CHILD') {
    const rawChildFare = baseFare * 0.66;
    adjustedBaseFare = Math.ceil(rawChildFare / 5) * 5;
    notes.push('Child discount applied (66% of adult fare, rounded to ৳5)');
  }

  // Senior Citizen (65+ years): 25% discount (rounded up to nearest ৳5)
  if (passengerType === 'SENIOR') {
    const rawSeniorFare = baseFare * 0.75;
    adjustedBaseFare = Math.ceil(rawSeniorFare / 5) * 5;
    notes.push('Senior citizen 25% concession applied');
  }

  // 15% VAT applies to AC & First class coaches; 0% on Shovon/S_Chair/Shulov
  const isAcOrFirstClass = [
    'AC_B',
    'AC_S',
    'SNIGDHA',
    'F_BERTH',
    'F_SEAT',
    'F_CHAIR',
  ].includes(upperClass);

  const vatRate = isAcOrFirstClass ? 0.15 : 0;
  const vatAmount = isAcOrFirstClass ? Math.round(adjustedBaseFare * 0.15) : 0;

  // Bedding charge for AC_B and F_BERTH (৳50)
  let beddingCharge = 0;
  if (['AC_B', 'F_BERTH'].includes(upperClass) || includeBedding) {
    beddingCharge = BEDDING_CHARGE_BDT;
    notes.push('৳50 Official Linen & Bedding Charge included');
  }

  const serviceCharge = ONLINE_SERVICE_CHARGE_BDT; // ৳0
  const totalFare = adjustedBaseFare + vatAmount + beddingCharge + serviceCharge;
  const discountApplied = baseFare - adjustedBaseFare;

  return {
    baseFare,
    adjustedBaseFare,
    vatRate,
    vatAmount,
    beddingCharge,
    serviceCharge,
    totalFare,
    discountApplied,
    notes,
  };
}

/**
 * 4. Cancellation & Refund Deduction Engine
 */
export function calculateRefundAmount(params: RefundCalculationParams): RefundBreakdown {
  const { totalPaid, departureTime, requestTime = new Date(), isInternational, isLateWebhookRaceLoser } = params;

  // 1ms Race Loser Auto-Refund Exception: 100% refund, ৳0 deduction
  if (isLateWebhookRaceLoser) {
    return {
      totalPaid,
      deductionPercentage: 0,
      deductionAmount: 0,
      refundAmount: totalPaid,
      isRefundable: true,
      reasonEn: 'Full 100% automated refund due to settlement race resolution (Seat already committed)',
      reasonBn: 'সিট অন্য বুকিংয়ে বরাদ্দ হওয়ায় সম্পূর্ণ ১০০% স্বয়ংক্রিয় রিফান্ড',
    };
  }

  const dep = new Date(departureTime).getTime();
  const req = new Date(requestTime).getTime();
  const hoursUntilDeparture = (dep - req) / (1000 * 60 * 60);

  if (hoursUntilDeparture < 0) {
    return {
      totalPaid,
      deductionPercentage: 100,
      deductionAmount: totalPaid,
      refundAmount: 0,
      isRefundable: false,
      reasonEn: 'Train has already departed. Tickets are non-refundable.',
      reasonBn: 'ট্রেন ইতিমধ্যে ছেড়ে গেছে। টিকিট ফেরতযোগ্য নয়।',
    };
  }

  // INTERNATIONAL TRAINS (Maitree, Bandhan, Mitali)
  if (isInternational) {
    if (hoursUntilDeparture > 120) {
      // > 120 hours: flat ৳40 deduction
      const deduction = Math.min(40, totalPaid);
      return {
        totalPaid,
        deductionPercentage: Math.round((deduction / totalPaid) * 100),
        deductionAmount: deduction,
        refundAmount: totalPaid - deduction,
        isRefundable: true,
        reasonEn: 'Cancelled >120h before departure (flat ৳40 clerk fee deducted).',
        reasonBn: 'যাত্রার ১২০ ঘণ্টার বেশি আগে বাতিলের ক্ষেত্রে ৪০ টাকা ক্লার্ক ফি কর্তন।',
      };
    } else if (hoursUntilDeparture >= 96) {
      const deduction = Math.round(totalPaid * 0.5);
      return {
        totalPaid,
        deductionPercentage: 50,
        deductionAmount: deduction,
        refundAmount: totalPaid - deduction,
        isRefundable: true,
        reasonEn: 'Cancelled 96–120h before departure (50% deducted).',
        reasonBn: 'যাত্রার ৯৬ থেকে ১২০ ঘণ্টা আগে বাতিলে ৫০% কর্তন।',
      };
    } else if (hoursUntilDeparture >= 72) {
      const deduction = Math.round(totalPaid * 0.75);
      return {
        totalPaid,
        deductionPercentage: 75,
        deductionAmount: deduction,
        refundAmount: totalPaid - deduction,
        isRefundable: true,
        reasonEn: 'Cancelled 72–96h before departure (75% deducted).',
        reasonBn: 'যাত্রার ৭২ থেকে ৯৬ ঘণ্টা আগে বাতিলে ৭৫% কর্তন।',
      };
    } else {
      return {
        totalPaid,
        deductionPercentage: 100,
        deductionAmount: totalPaid,
        refundAmount: 0,
        isRefundable: false,
        reasonEn: 'Cancelled <72h before departure for international train. Non-refundable.',
        reasonBn: 'যাত্রার ৭২ ঘণ্টার কম সময়ে আন্তর্জাতিক টিকিট অ-ফেরতযোগ্য।',
      };
    }
  }

  // DOMESTIC INTERCITY TRAINS
  if (hoursUntilDeparture > 48) {
    // > 48 hours: max(10%, ৳40)
    const deduction = Math.max(40, Math.round(totalPaid * 0.1));
    const finalDeduction = Math.min(deduction, totalPaid);
    return {
      totalPaid,
      deductionPercentage: Math.round((finalDeduction / totalPaid) * 100),
      deductionAmount: finalDeduction,
      refundAmount: totalPaid - finalDeduction,
      isRefundable: true,
      reasonEn: 'Cancelled >48h before departure (10% or min ৳40 deducted).',
      reasonBn: 'যাত্রার ৪৮ ঘণ্টার বেশি আগে বাতিলে ১০% (বা নূন্যতম ৪০ টাকা) কর্তন।',
    };
  } else if (hoursUntilDeparture >= 24) {
    // 24–48 hours: max(25%, ৳40)
    const deduction = Math.max(40, Math.round(totalPaid * 0.25));
    const finalDeduction = Math.min(deduction, totalPaid);
    return {
      totalPaid,
      deductionPercentage: Math.round((finalDeduction / totalPaid) * 100),
      deductionAmount: finalDeduction,
      refundAmount: totalPaid - finalDeduction,
      isRefundable: true,
      reasonEn: 'Cancelled 24–48h before departure (25% or min ৳40 deducted).',
      reasonBn: 'যাত্রার ২৪ থেকে ৪৮ ঘণ্টা আগে বাতিলে ২৫% কর্তন।',
    };
  } else if (hoursUntilDeparture >= 12) {
    // 12–24 hours: max(50%, ৳40)
    const deduction = Math.max(40, Math.round(totalPaid * 0.5));
    const finalDeduction = Math.min(deduction, totalPaid);
    return {
      totalPaid,
      deductionPercentage: Math.round((finalDeduction / totalPaid) * 100),
      deductionAmount: finalDeduction,
      refundAmount: totalPaid - finalDeduction,
      isRefundable: true,
      reasonEn: 'Cancelled 12–24h before departure (50% deducted).',
      reasonBn: 'যাত্রার ১২ থেকে ২৪ ঘণ্টা আগে বাতিলে ৫০% কর্তন।',
    };
  } else if (hoursUntilDeparture >= 6) {
    // 6–12 hours: max(75%, ৳40)
    const deduction = Math.max(40, Math.round(totalPaid * 0.75));
    const finalDeduction = Math.min(deduction, totalPaid);
    return {
      totalPaid,
      deductionPercentage: Math.round((finalDeduction / totalPaid) * 100),
      deductionAmount: finalDeduction,
      refundAmount: totalPaid - finalDeduction,
      isRefundable: true,
      reasonEn: 'Cancelled 6–12h before departure (75% deducted).',
      reasonBn: 'যাত্রার ৬ থেকে ১২ ঘণ্টা আগে বাতিলে ৭৫% কর্তন।',
    };
  } else {
    // < 6 hours: Non-refundable
    return {
      totalPaid,
      deductionPercentage: 100,
      deductionAmount: totalPaid,
      refundAmount: 0,
      isRefundable: false,
      reasonEn: 'Cancelled less than 6 hours before departure. Non-refundable per BR policy.',
      reasonBn: 'যাত্রার ৬ ঘণ্টার কম সময়ে টিকিট অ-ফেরতযোগ্য।',
    };
  }
}

/**
 * 5. Official Baggage Allowance Limits
 */
export function getFreeBaggageLimit(coachClass: string): { limitKg: number; descriptionEn: string; descriptionBn: string } {
  const upper = coachClass.toUpperCase();
  if (['AC_B', 'AC_S', 'SNIGDHA'].includes(upper)) {
    return {
      limitKg: 56,
      descriptionEn: 'AC Classes: Up to 56 kg free luggage per passenger',
      descriptionBn: 'এসি শ্রেণি: যাত্রীপ্রতি সর্বোচ্চ ৫৬ কেজি পর্যন্ত বিনামূল্যে লাগেজ বহনযোগ্য',
    };
  }
  if (['F_BERTH', 'F_SEAT', 'F_CHAIR'].includes(upper)) {
    return {
      limitKg: 37.5,
      descriptionEn: 'First Class: Up to 37.5 kg free luggage per passenger',
      descriptionBn: 'প্রথম শ্রেণি: যাত্রীপ্রতি সর্বোচ্চ ৩৭.৫ কেজি পর্যন্ত বিনামূল্যে লাগেজ বহনযোগ্য',
    };
  }
  if (['S_CHAIR', 'SHOVON'].includes(upper)) {
    return {
      limitKg: 28,
      descriptionEn: 'Shovon / S-Chair: Up to 28 kg free luggage per passenger',
      descriptionBn: 'শোভন চেয়ার / শোভন: যাত্রীপ্রতি সর্বোচ্চ ২৮ কেজি পর্যন্ত বিনামূল্যে লাগেজ বহনযোগ্য',
    };
  }
  return {
    limitKg: 23,
    descriptionEn: 'Shulov / Commuter: Up to 23 kg free luggage per passenger',
    descriptionBn: 'সুলভ / কমিউটার: যাত্রীপ্রতি সর্বোচ্চ ২৩ কেজি পর্যন্ত বিনামূল্যে লাগেজ বহনযোগ্য',
  };
}

export * from './design-tokens';
export * from './api-config';

export const PROHIBITED_ITEMS = [
  'Explosives, flammable liquids, compressed gas cylinders',
  'Corrosive chemicals, poisons, toxic substances',
  'Illegal narcotics, unstamped contraband',
  'Uncaged live animals or offensive smelling cargo',
];
