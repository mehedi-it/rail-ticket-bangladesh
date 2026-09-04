import { PaymentGateway, PaymentVerifyResponse, RefundResponse } from '@rail-bd/payments';
import { generateRotatingQR, generateEd25519KeyPair } from '@rail-bd/ticket-crypto';

export interface SettlementResult {
  status: 'CONFIRMED' | 'REFUNDED' | 'FAILED';
  pnr: string;
  paymentVerify: PaymentVerifyResponse;
  refundResult?: RefundResponse;
  qrPayload?: string;
  signature?: string;
  message: string;
}

export class SettlementSaga {
  private static cachedKeyPair: CryptoKeyPair | null = null;

  static async getKeyPair(): Promise<CryptoKeyPair> {
    if (!this.cachedKeyPair) {
      this.cachedKeyPair = await generateEd25519KeyPair();
    }
    return this.cachedKeyPair;
  }

  /**
   * Executes the full settlement saga:
   * 1. Verifies gateway payment
   * 2. Attempts atomic seat confirmation in CoachSeatDO
   * 3. If race loss / hold expired: triggers automatic rollback refund immediately!
   * 4. If success: issues Ed25519 signed QR boarding pass
   */
  static async execute(
    gateway: PaymentGateway,
    paymentId: string,
    pnr: string,
    ticketDetails: {
      trainNumber: string;
      travelDate: string;
      fromStation: string;
      toStation: string;
      coachCode: string;
      seatNumbers: string[];
      passengerNidLast4: string[];
      totalFare: number;
    },
    confirmInDO: () => Promise<{ success: boolean; errorMessage?: string }>,
    simulateLateRaceLoss: boolean = false
  ): Promise<SettlementResult> {
    // 1. Verify Payment with Payment Gateway
    const paymentVerify = await gateway.verifyPayment({
      paymentId,
      pnr,
      gateway: gateway.gatewayType,
      simulateLateRaceLoss,
    });

    if (!paymentVerify.success) {
      return {
        status: 'FAILED',
        pnr,
        paymentVerify,
        message: 'Payment verification failed at gateway provider.',
      };
    }

    // 2. If simulation asked for late race loss OR if confirmation in DO fails
    let doConfirmResult: { success: boolean; errorMessage?: string } = { success: false };

    if (!simulateLateRaceLoss) {
      doConfirmResult = await confirmInDO();
    } else {
      doConfirmResult = {
        success: false,
        errorMessage: 'Seat hold expired 1ms prior to webhook arrival; seat acquired by another session.',
      };
    }

    // 3. Handle Seat Confirmation Failure -> Trigger Immediate Automated Refund
    if (!doConfirmResult.success) {
      const refundResult = await gateway.executeRefund({
        paymentId,
        gatewayTrxId: paymentVerify.gatewayTrxId,
        amount: paymentVerify.amount,
        reason: doConfirmResult.errorMessage || 'Seat hold expired before payment confirmation',
        pnr,
      });

      return {
        status: 'REFUNDED',
        pnr,
        paymentVerify,
        refundResult,
        message: `Seat allocation failed (${doConfirmResult.errorMessage}). Automatic full refund of ৳${paymentVerify.amount} processed.`,
      };
    }

    // 4. Confirmation Succeeded: Generate Cryptographically Signed Ed25519 Boarding Pass
    const keys = await this.getKeyPair();
    const qrInfo = await generateRotatingQR(
      {
        pnr,
        trainNumber: ticketDetails.trainNumber,
        travelDate: ticketDetails.travelDate,
        fromStation: ticketDetails.fromStation,
        toStation: ticketDetails.toStation,
        coachCode: ticketDetails.coachCode,
        seatNumbers: ticketDetails.seatNumbers,
        passengerNidLast4: ticketDetails.passengerNidLast4,
      },
      keys.privateKey
    );

    return {
      status: 'CONFIRMED',
      pnr,
      paymentVerify,
      qrPayload: qrInfo.qrText,
      signature: qrInfo.signature,
      message: 'Booking confirmed and ticket digitally signed with Ed25519.',
    };
  }
}
