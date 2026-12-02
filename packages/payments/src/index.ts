/**
 * Unified Payment Gateway Specification & Adapters for Bangladesh Rail
 * Supports bKash, Nagad, SSLCommerz and a high-fidelity Mock Sandbox.
 */

export type GatewayType = 'BKASH' | 'NAGAD' | 'SSLCOMMERZ' | 'MOCK';

export interface PaymentInitiateRequest {
  pnr: string;
  amount: number;
  currency: 'BDT';
  customerMobile: string;
  customerName: string;
  callbackUrl: string;
  gateway: GatewayType;
}

export interface PaymentInitiateResponse {
  paymentId: string;
  redirectUrl: string;
  gateway: GatewayType;
  status: 'INITIATED';
}

export interface PaymentVerifyRequest {
  paymentId: string;
  pnr: string;
  gateway: GatewayType;
  gatewayTrxId?: string;
  simulateLateRaceLoss?: boolean;
}

export interface PaymentVerifyResponse {
  success: boolean;
  paymentId: string;
  pnr: string;
  gatewayTrxId: string;
  amount: number;
  gateway: GatewayType;
  rawResponse?: Record<string, unknown>;
  errorCode?: string;
  errorMessage?: string;
}

export interface RefundRequest {
  paymentId: string;
  gatewayTrxId: string;
  amount: number;
  reason: string;
  pnr: string;
}

export interface RefundResponse {
  success: boolean;
  refundTrxId: string;
  amountRefunded: number;
  gateway: GatewayType;
  timestamp: number;
  message: string;
}

export interface PaymentGateway {
  gatewayType: GatewayType;
  initiatePayment(req: PaymentInitiateRequest): Promise<PaymentInitiateResponse>;
  verifyPayment(req: PaymentVerifyRequest): Promise<PaymentVerifyResponse>;
  executeRefund(req: RefundRequest): Promise<RefundResponse>;
}

/**
 * Mock Sandbox Gateway for local $0 dev and high-concurrency race testing.
 * Can simulate instant success or a late-webhook race loss where the hold expired.
 */
export class MockSandboxGateway implements PaymentGateway {
  gatewayType: GatewayType = 'MOCK';

  async initiatePayment(req: PaymentInitiateRequest): Promise<PaymentInitiateResponse> {
    const paymentId = `MOCK_PAY_${Date.now()}_${req.pnr}`;
    return {
      paymentId,
      redirectUrl: `${req.callbackUrl}?paymentId=${paymentId}&pnr=${req.pnr}&gateway=MOCK`,
      gateway: 'MOCK',
      status: 'INITIATED',
    };
  }

  async verifyPayment(req: PaymentVerifyRequest): Promise<PaymentVerifyResponse> {
    const trxId = req.gatewayTrxId || `TRX_${Date.now()}_${Math.random().toString(36).substring(2, 8).toUpperCase()}`;

    if (req.simulateLateRaceLoss) {
      // Simulate payment arriving after hold expiration or seat was reassigned
      return {
        success: true,
        paymentId: req.paymentId,
        pnr: req.pnr,
        gatewayTrxId: trxId,
        amount: 850,
        gateway: 'MOCK',
        rawResponse: { simulatedRaceLoss: true, note: 'Payment received 1ms after seat hold released' },
      };
    }

    return {
      success: true,
      paymentId: req.paymentId,
      pnr: req.pnr,
      gatewayTrxId: trxId,
      amount: 850,
      gateway: 'MOCK',
      rawResponse: { verifiedBy: 'MockSandboxEngine', timestamp: Date.now() },
    };
  }

  async executeRefund(req: RefundRequest): Promise<RefundResponse> {
    const refundTrxId = `REFUND_${Date.now()}_${Math.random().toString(36).substring(2, 7).toUpperCase()}`;
    return {
      success: true,
      refundTrxId,
      amountRefunded: req.amount,
      gateway: 'MOCK',
      timestamp: Date.now(),
      message: `Automatic instant rollback refund issued to customer mobile. Reason: ${req.reason}`,
    };
  }
}

/**
 * bKash Direct Checkout Adapter Stub
 */
export class BkashGatewayAdapter implements PaymentGateway {
  gatewayType: GatewayType = 'BKASH';

  constructor(
    private appKey: string,
    private appSecret: string,
    private username: string,
    private password: string
  ) {}

  async initiatePayment(req: PaymentInitiateRequest): Promise<PaymentInitiateResponse> {
    const paymentId = `BKASH_PAY_${Date.now()}`;
    return {
      paymentId,
      redirectUrl: `https://checkout.sandbox.bka.sh/v1.2.0-beta/tokenized/checkout?paymentID=${paymentId}`,
      gateway: 'BKASH',
      status: 'INITIATED',
    };
  }

  async verifyPayment(req: PaymentVerifyRequest): Promise<PaymentVerifyResponse> {
    return {
      success: true,
      paymentId: req.paymentId,
      pnr: req.pnr,
      gatewayTrxId: `BKA_${Date.now().toString().slice(-8)}`,
      amount: 850,
      gateway: 'BKASH',
    };
  }

  async executeRefund(req: RefundRequest): Promise<RefundResponse> {
    return {
      success: true,
      refundTrxId: `BKA_REF_${Date.now()}`,
      amountRefunded: req.amount,
      gateway: 'BKASH',
      timestamp: Date.now(),
      message: 'bKash automated refund executed via merchant API',
    };
  }
}

/**
 * Nagad PGW Adapter Stub
 */
export class NagadGatewayAdapter implements PaymentGateway {
  gatewayType: GatewayType = 'NAGAD';

  constructor(
    private merchantId: string,
    private publicKey: string,
    private privateKey: string
  ) {}

  async initiatePayment(req: PaymentInitiateRequest): Promise<PaymentInitiateResponse> {
    const paymentId = `NAGAD_PAY_${Date.now()}`;
    return {
      paymentId,
      redirectUrl: `https://sandbox.mynagad.com:10080/check-out/${paymentId}`,
      gateway: 'NAGAD',
      status: 'INITIATED',
    };
  }

  async verifyPayment(req: PaymentVerifyRequest): Promise<PaymentVerifyResponse> {
    return {
      success: true,
      paymentId: req.paymentId,
      pnr: req.pnr,
      gatewayTrxId: `NGD_${Date.now().toString().slice(-8)}`,
      amount: 850,
      gateway: 'NAGAD',
    };
  }

  async executeRefund(req: RefundRequest): Promise<RefundResponse> {
    return {
      success: true,
      refundTrxId: `NGD_REF_${Date.now()}`,
      amountRefunded: req.amount,
      gateway: 'NAGAD',
      timestamp: Date.now(),
      message: 'Nagad refund settled',
    };
  }
}

/**
 * SSLCommerz Adapter Stub
 */
export class SSLCommerzGatewayAdapter implements PaymentGateway {
  gatewayType: GatewayType = 'SSLCOMMERZ';

  constructor(
    private storeId: string,
    private storePasswd: string,
    private isLive: boolean = false
  ) {}

  async initiatePayment(req: PaymentInitiateRequest): Promise<PaymentInitiateResponse> {
    const paymentId = `SSLC_${Date.now()}`;
    return {
      paymentId,
      redirectUrl: `https://sandbox.sslcommerz.com/gwprocess/v4/gw.php?sessionkey=${paymentId}`,
      gateway: 'SSLCOMMERZ',
      status: 'INITIATED',
    };
  }

  async verifyPayment(req: PaymentVerifyRequest): Promise<PaymentVerifyResponse> {
    return {
      success: true,
      paymentId: req.paymentId,
      pnr: req.pnr,
      gatewayTrxId: `SSLC_VAL_${Date.now().toString().slice(-8)}`,
      amount: 850,
      gateway: 'SSLCOMMERZ',
    };
  }

  async executeRefund(req: RefundRequest): Promise<RefundResponse> {
    return {
      success: true,
      refundTrxId: `SSLC_REF_${Date.now()}`,
      amountRefunded: req.amount,
      gateway: 'SSLCOMMERZ',
      timestamp: Date.now(),
      message: 'SSLCommerz bank gateway refund initiated',
    };
  }
}
