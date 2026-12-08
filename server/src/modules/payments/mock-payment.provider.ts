import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { z } from 'zod';
import { env } from '../../config/env.js';
import type {
  CheckoutRequest,
  CheckoutSession,
  PaymentProvider,
  VerifiedWebhook,
} from './payment-provider.js';

export const mockWebhookSchema = z.object({
  orderCode: z.string().min(1).max(64),
  amount: z.number().int().min(0),
  /** PAID hoặc FAILED. */
  status: z.enum(['PAID', 'FAILED']),
  transactionId: z.string().min(1).max(128),
  signature: z.string().regex(/^[0-9a-f]{64}$/),
});
export type MockWebhook = z.infer<typeof mockWebhookSchema>;

/**
 * Cổng thanh toán giả lập cho bản demo: không có tiền thật.
 * Link thanh toán mở trang /api/payments/mock/checkout/:orderCode có hai nút Thành công / Thất bại;
 * bấm nút thì server tự gửi một webhook đã ký giống cổng thật, đi qua đúng luồng xử lý webhook.
 */
@Injectable()
export class MockPaymentProvider implements PaymentProvider {
  readonly name = 'MOCK';

  async createCheckout(request: CheckoutRequest): Promise<CheckoutSession> {
    const base = (env().API_PUBLIC_URL ?? '').replace(/\/+$/, '');
    return {
      checkoutUrl: `${base}/api/payments/mock/checkout/${encodeURIComponent(request.orderCode)}`,
    };
  }

  verifyWebhook(body: unknown): VerifiedWebhook | null {
    const parsed = mockWebhookSchema.safeParse(body);
    if (!parsed.success) return null;
    const payload = parsed.data;
    const expected = Buffer.from(this.sign(payload), 'hex');
    const given = Buffer.from(payload.signature, 'hex');
    if (expected.length !== given.length || !timingSafeEqual(expected, given))
      return null;
    return {
      orderCode: payload.orderCode,
      providerTxnId: `MOCK-${payload.transactionId}`,
      amount: payload.amount,
      success: payload.status === 'PAID',
      raw: { ...payload },
    };
  }

  /** Webhook đã ký mà trang giả lập gửi khi người dùng bấm nút. */
  buildWebhook(
    orderCode: string,
    amount: number,
    status: MockWebhook['status'],
  ): MockWebhook {
    const unsigned = {
      orderCode,
      amount,
      status,
      transactionId: `${Date.now().toString(36)}${randomBytes(4).toString('hex')}`,
    };
    return { ...unsigned, signature: this.sign(unsigned) };
  }

  private sign(payload: Omit<MockWebhook, 'signature'>): string {
    const data = `${payload.orderCode}|${payload.amount}|${payload.status}|${payload.transactionId}`;
    return createHmac('sha256', this.key()).update(data).digest('hex');
  }

  private key(): string {
    const configured = env().PAYMENT_CHECKSUM_KEY;
    if (configured) return configured;
    return createHmac('sha256', env().JWT_ACCESS_SECRET)
      .update('webie-mock-payment')
      .digest('hex');
  }
}
