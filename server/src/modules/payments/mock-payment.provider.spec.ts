import { MockPaymentProvider } from './mock-payment.provider.js';
import { invoiceNumber } from './invoice-number.js';
import { newOrderCode } from './payments.service.js';

describe('MockPaymentProvider', () => {
  beforeAll(() => {
    process.env.DB_HOST ??= 'localhost';
    process.env.DB_NAME ??= 'test';
    process.env.DB_USER ??= 'test';
    process.env.DB_PASSWORD ??= '';
    process.env.JWT_ACCESS_SECRET ??= 'x'.repeat(48);
  });

  const provider = new MockPaymentProvider();

  it('accepts its own signed webhook', () => {
    const webhook = provider.buildWebhook('WT1', 500_000, 'PAID');
    expect(provider.verifyWebhook(webhook)).toMatchObject({
      orderCode: 'WT1',
      amount: 500_000,
      success: true,
    });
  });

  it('rejects a webhook whose amount or status was changed after signing', () => {
    const webhook = provider.buildWebhook('WT1', 500_000, 'FAILED');
    expect(provider.verifyWebhook({ ...webhook, amount: 1 })).toBeNull();
    expect(provider.verifyWebhook({ ...webhook, status: 'PAID' })).toBeNull();
    expect(provider.verifyWebhook({ orderCode: 'WT1' })).toBeNull();
  });
});

describe('payment helpers', () => {
  it('numbers invoices by Vietnam year and booking id', () => {
    expect(invoiceNumber(123, new Date('2026-12-31T17:30:00Z'))).toBe('INV-2027-000123');
  });

  it('makes unique, hard-to-guess order codes', () => {
    const codes = new Set(Array.from({ length: 100 }, newOrderCode));
    expect(codes.size).toBe(100);
    expect(newOrderCode()).toMatch(/^WT[0-9A-Z]{20,}$/);
  });
});
