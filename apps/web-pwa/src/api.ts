import { ALL_STATIONS, ALL_TRAINS, calculateFare, computeSegmentMask } from '@rail-bd/db-schema';
import { getApiBaseUrl, ApiUnreachableError, ApiHttpError } from '@rail-bd/core-rules';
import { VerificationRequest, VerificationResult, MockPorichoyAdapter } from '@rail-bd/identity';

const API_BASE = getApiBaseUrl(import.meta.env.VITE_API_URL);
const mockIdentity = new MockPorichoyAdapter('BD_RAIL_SECURITY_PEPPER_2026');

async function apiFetch(path: string, init?: RequestInit): Promise<Response> {
  try {
    const token = typeof localStorage !== 'undefined' ? localStorage.getItem('auth_token') : null;
    const headers = new Headers(init?.headers || {});
    if (token && !headers.has('Authorization')) {
      headers.set('Authorization', `Bearer ${token}`);
    }
    return await fetch(`${API_BASE}${path}`, { ...init, headers });
  } catch (err: any) {
    throw new ApiUnreachableError(err?.message);
  }
}

export interface TrainSearchResult {
  trainId: string;
  trainNumber: string;
  nameEn: string;
  nameBn: string;
  category?: string;
  zone?: string;
  gaugeType?: 'MG' | 'BG' | 'DUAL';
  offDay?: string;
  departureTime: string;
  arrivalTime: string;
  durationMinutes?: number;
  fromStation: string;
  toStation: string;
  fromStationNameEn?: string;
  fromStationNameBn?: string;
  toStationNameEn?: string;
  toStationNameBn?: string;
  travelDate: string;
  distanceKm: number;
  segmentMask: number;
  coachClasses: {
    coachCode?: string;
    className?: string;
    coachClass?: string;
    totalSeats?: number;
    availableSeats: number;
    waitlistCount?: number;
    baseFare?: number;
    fare: number;
    vat: number;
    beddingCharge?: number;
    totalFare?: number;
  }[];
}

export interface CoachSeatInfo {
  seatId: string;
  coachCode: string;
  row?: number;
  column?: number;
  positionLabel?: string;
  facing?: 'FORWARD' | 'BACKWARD';
  isWindow?: boolean;
  berthType?: string;
  status: 'AVAILABLE' | 'HELD' | 'BOOKED' | 'COOLDOWN';
  holdExpiresAt?: number | null;
}

export type DemoPaymentMethod = 'BKASH' | 'NAGAD' | 'ROCKET' | 'UPAY' | 'CARD' | 'SSLCOMMERZ';

export const apiClient = {
  API_BASE,

  getPdfUrl(pnr: string): string {
    return `${API_BASE}/bookings/ticket/${pnr}/pdf`;
  },

  async getStations() {
    try {
      const res = await fetch(`${API_BASE}/stations`);
      if (res.ok) return await res.json();
    } catch {}
    return ALL_STATIONS;
  },

  async searchTrains(
    from: string,
    to: string,
    date: string,
    category: string = 'ALL',
    coachClass: string = 'ALL'
  ): Promise<TrainSearchResult[]> {
    const params = new URLSearchParams({ from, to, date, category, coachClass });
    const res = await apiFetch(`/trains/search?${params.toString()}`);
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new ApiHttpError(
        res.status,
        err.code || 'SEARCH_FAILED',
        err.message_bn || err.errorBn || 'ট্রেন অনুসন্ধানে সমস্যা হয়েছে।',
        err.message_en || err.error || 'Failed to search trains.'
      );
    }
    return await res.json();
  },

  async getCoachLayout(
    trainId: string,
    coachCode: string,
    coachClass: string,
    gauge: 'MG' | 'BG',
    date: string,
    segmentMask: number = 15
  ): Promise<{ coachCode: string; coachClass: string; gaugeType: string; totalSeats: number; seats: CoachSeatInfo[] }> {
    const params = new URLSearchParams({
      class: coachClass,
      gauge,
      date,
      segmentMask: String(segmentMask),
    });
    const res = await fetch(`${API_BASE}/trains/${trainId}/coaches/${coachCode}/layout?${params.toString()}`);
    if (!res.ok) {
      throw new Error('Failed to load coach seat map');
    }
    return await res.json();
  },

  async verifyIdentity(req: VerificationRequest): Promise<VerificationResult> {
    return await mockIdentity.verify(req);
  },

  async registerCitizen(payload: {
    mobile: string;
    otp: string;
    idType: 'NID' | 'BRN';
    idNumber: string;
    dob: string;
    fullNameEn: string;
    fullNameBn: string;
  }) {
    const res = await fetch(`${API_BASE}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.errorBn || data.error || 'Registration failed');
    localStorage.setItem('rail_bd_citizen', JSON.stringify(data.user));
    return data;
  },

  async holdSeats(payload: {
    trainId: string;
    travelDate: string;
    coachCode: string;
    coachClass?: string;
    seats: string[];
    segmentMask: number;
    userId?: string;
    userHash?: string;
    fromStationId: string;
    toStationId: string;
    baseFare?: number;
    totalFare?: number;
    passengers?: any[];
  }) {
    const res = await fetch(`${API_BASE}/bookings/hold`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.errorBn || data.error || 'Seat hold failed');
    }
    return data;
  },

  async initiatePayment(pnr: string, method: DemoPaymentMethod) {
    const res = await fetch(`${API_BASE}/payments/initiate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pnr, method }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Payment initiation failed');
    return data;
  },

  async submitPaymentIpn(
    gatewayTxnId: string,
    pnr: string,
    outcome: 'SUCCESS' | 'FAIL' | 'CANCEL' | 'LATE_RACE_LOSS'
  ) {
    const res = await fetch(`${API_BASE}/payments/ipn`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ gatewayTxnId, pnr, outcome }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Payment verification failed');
    if (data.ticket) {
      this.cacheTicketOffline(data.ticket);
    }
    return data;
  },

  cacheTicketOffline(ticket: any) {
    try {
      const existing = JSON.parse(localStorage.getItem('rail_bd_offline_tickets') || '{}');
      existing[ticket.pnr] = ticket;
      localStorage.setItem('rail_bd_offline_tickets', JSON.stringify(existing));
    } catch {}
  },

  getOfflineTicket(pnr: string) {
    try {
      const existing = JSON.parse(localStorage.getItem('rail_bd_offline_tickets') || '{}');
      return existing[pnr] || null;
    } catch {
      return null;
    }
  },

  async getTicket(pnr: string) {
    try {
      const res = await fetch(`${API_BASE}/bookings/ticket/${pnr}`);
      if (res.ok) {
        const data = await res.json();
        if (data.ticket) this.cacheTicketOffline(data.ticket);
        return data;
      }
    } catch {}
    const offline = this.getOfflineTicket(pnr);
    return offline ? { ticket: offline, qrText: offline.qrPayload || '' } : null;
  },

  async getUserTickets() {
    try {
      const res = await fetch(`${API_BASE}/user/tickets`);
      if (res.ok) return await res.json();
    } catch {}
    try {
      const existing = JSON.parse(localStorage.getItem('rail_bd_offline_tickets') || '{}');
      return Object.values(existing);
    } catch {
      return [];
    }
  },

  async verifyTicketPublic(pnr: string, mobile?: string) {
    const params = new URLSearchParams({ pnr });
    if (mobile) params.set('mobile', mobile);
    const res = await fetch(`${API_BASE}/tickets/verify?${params.toString()}`);
    const data = await res.json();
    if (!res.ok) throw new Error(data.errorBn || data.error || 'Ticket not found');
    return data;
  },

  async getCancelPreview(pnr: string) {
    const res = await fetch(`${API_BASE}/bookings/cancel-preview?pnr=${encodeURIComponent(pnr)}`);
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Could not compute refund preview');
    return data;
  },

  async cancelTicket(pnr: string) {
    const res = await fetch(`${API_BASE}/bookings/cancel`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pnr }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Cancellation failed');
    return data;
  },

  async getWallet() {
    const res = await fetch(`${API_BASE}/user/wallet`);
    if (!res.ok) return { balanceBdt: 0, refunds: [] };
    return await res.json();
  },

  async getDemoInbox() {
    const res = await fetch(`${API_BASE}/user/inbox`);
    if (!res.ok) return { total: 0, messages: [] };
    return await res.json();
  },

  // Internal load-management check (neutral wording only)
  async checkLoadStatus(ticketNumber: number, ticketId: string) {
    try {
      const res = await fetch(`${API_BASE}/waiting-room/status?num=${ticketNumber}&id=${ticketId}`);
      if (res.ok) return await res.json();
    } catch {}
    return { isAdmitted: true };
  },
};
