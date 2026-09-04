export interface QueueEntry {
  ticketId: string;
  ticketNumber: number;
  clientIp: string;
  nidHash?: string;
  enqueuedAt: number;
}

export interface WaitingRoomStatus {
  ticketId: string;
  ticketNumber: number;
  currentServing: number;
  peopleAhead: number;
  estimatedWaitSeconds: number;
  isAdmitted: boolean;
  accessToken?: string;
  expiresAt?: number;
}

export class WaitingRoomDO {
  private currentServing = 100;
  private totalEnqueued = 100;
  private admissions = new Map<string, { token: string; expiresAt: number }>();

  constructor(private ctx: DurableObjectState, private env: Record<string, unknown>) {
    // DO state initialization
  }

  async joinQueue(clientIp: string, nidHash?: string): Promise<WaitingRoomStatus> {
    this.totalEnqueued += 1;
    const ticketNumber = this.totalEnqueued;
    const ticketId = `EID_${ticketNumber}_${Date.now().toString(36)}`;

    // Calculate people ahead
    const peopleAhead = Math.max(0, ticketNumber - this.currentServing);
    const estimatedWaitSeconds = Math.ceil(peopleAhead * 1.5); // ~1.5s per person rate

    return {
      ticketId,
      ticketNumber,
      currentServing: this.currentServing,
      peopleAhead,
      estimatedWaitSeconds,
      isAdmitted: peopleAhead <= 0,
      accessToken: peopleAhead <= 0 ? `EID_PASS_${ticketId}_${Date.now()}` : undefined,
      expiresAt: peopleAhead <= 0 ? Date.now() + 10 * 60 * 1000 : undefined,
    };
  }

  async checkStatus(ticketNumber: number, ticketId: string): Promise<WaitingRoomStatus> {
    const peopleAhead = Math.max(0, ticketNumber - this.currentServing);
    const isAdmitted = peopleAhead <= 0;
    const estimatedWaitSeconds = Math.ceil(peopleAhead * 1.5);

    let tokenData = this.admissions.get(ticketId);
    if (isAdmitted && !tokenData) {
      tokenData = {
        token: `EID_PASS_${ticketId}_${Date.now()}`,
        expiresAt: Date.now() + 10 * 60 * 1000,
      };
      this.admissions.set(ticketId, tokenData);
    }

    return {
      ticketId,
      ticketNumber,
      currentServing: this.currentServing,
      peopleAhead,
      estimatedWaitSeconds,
      isAdmitted,
      accessToken: tokenData?.token,
      expiresAt: tokenData?.expiresAt,
    };
  }

  async admitBatch(count: number = 25): Promise<{ newlyServing: number; totalEnqueued: number }> {
    this.currentServing = Math.min(this.totalEnqueued, this.currentServing + count);
    return {
      newlyServing: this.currentServing,
      totalEnqueued: this.totalEnqueued,
    };
  }

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    const action = url.pathname.split('/').pop();

    if (action === 'join' && request.method === 'POST') {
      const body = (await request.json()) as { clientIp: string; nidHash?: string };
      const res = await this.joinQueue(body.clientIp || '127.0.0.1', body.nidHash);
      return new Response(JSON.stringify(res), { headers: { 'Content-Type': 'application/json' } });
    }

    if (action === 'status') {
      const ticketNumber = parseInt(url.searchParams.get('num') || '0', 10);
      const ticketId = url.searchParams.get('id') || '';
      const res = await this.checkStatus(ticketNumber, ticketId);
      return new Response(JSON.stringify(res), { headers: { 'Content-Type': 'application/json' } });
    }

    if (action === 'admit-batch' && request.method === 'POST') {
      const body = (await request.json().catch(() => ({}))) as { count?: number };
      const res = await this.admitBatch(body.count || 25);
      return new Response(JSON.stringify(res), { headers: { 'Content-Type': 'application/json' } });
    }

    return new Response('Not found', { status: 404 });
  }
}
