import { describe, expect, it } from 'vitest';
import { availabilityQuerySchema, bookingRequestSchema } from './bookings.schemas.js';

const base = { bookingType: 'ROOM', roomId: 1, startDate: '2026-12-16' };

describe('bookingRequestSchema theo giờ', () => {
  it('nhận khoảng giờ liền nhau trong giờ mở cửa', () => {
    expect(bookingRequestSchema.safeParse({ ...base, periodUnit: 'HOUR', periodCount: 3, startHour: 8 }).success).toBe(true);
  });

  it('cần startHour khi HOUR, không nhận startHour với đơn vị khác', () => {
    expect(bookingRequestSchema.safeParse({ ...base, periodUnit: 'HOUR', periodCount: 1 }).success).toBe(false);
    expect(bookingRequestSchema.safeParse({ ...base, periodUnit: 'DAY', periodCount: 1, startHour: 9 }).success).toBe(false);
  });

  it('từ chối khoảng vắt qua nghỉ trưa hoặc quá 12 giờ', () => {
    expect(bookingRequestSchema.safeParse({ ...base, periodUnit: 'HOUR', periodCount: 2, startHour: 11 }).success).toBe(false);
    expect(bookingRequestSchema.safeParse({ ...base, periodUnit: 'HOUR', periodCount: 13, startHour: 8 }).success).toBe(false);
  });

  it('availability không nhận HOUR', () => {
    expect(availabilityQuerySchema.safeParse({ startDate: '2026-12-16', periodUnit: 'HOUR', periodCount: 1 }).success).toBe(false);
  });
});
