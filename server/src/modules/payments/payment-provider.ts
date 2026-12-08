/**
 * Lớp trừu tượng cổng thanh toán. Mỗi cổng (MOCK, PAYOS, VNPAY...) là một provider
 * cài interface này; PaymentsService không biết chi tiết của cổng nào.
 */
export interface CheckoutRequest {
  orderCode: string;
  amount: number;
  description: string;
  expiresAt: Date;
}

export interface CheckoutSession {
  /** Link người dùng mở để thanh toán. */
  checkoutUrl: string;
}

/** Kết quả webhook đã kiểm tra chữ ký. */
export interface VerifiedWebhook {
  orderCode: string;
  /** Mã giao dịch phía cổng; dùng chống ghi nhận hai lần. */
  providerTxnId: string;
  amount: number;
  success: boolean;
  raw: Record<string, unknown>;
}

export interface PaymentProvider {
  /** Tên lưu ở cột payments.provider và dùng trong /payments/webhook/:provider. */
  readonly name: string;
  createCheckout(request: CheckoutRequest): Promise<CheckoutSession>;
  /** null nếu chữ ký sai hoặc dữ liệu không hợp lệ. */
  verifyWebhook(
    body: unknown,
    headers: Record<string, string | string[] | undefined>,
  ): VerifiedWebhook | null;
}

export const PAYMENT_PROVIDER = Symbol('PAYMENT_PROVIDER');
