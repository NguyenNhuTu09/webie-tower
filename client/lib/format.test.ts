import { describe, expect, it } from 'vitest';
import { formatDate, formatDateTime, formatPeriod, formatVnd } from './format';
import { BOOKING_STATUS, statusView } from './status';

describe('format', () => {
  it('tiền VND không có phần lẻ', () => {
    expect(formatVnd(1500000).replace(/\s/g, ' ')).toBe('1.500.000 ₫');
  });

  it('ngày theo giờ Việt Nam: 17:30 UTC là sáng hôm sau ở VN', () => {
    expect(formatDate('2026-12-07T17:30:00.000Z')).toBe('08/12/2026');
    expect(formatDateTime('2026-12-07T17:30:00.000Z')).toBe('08/12/2026 00:30');
  });

  it('kỳ thuê', () => {
    expect(formatPeriod('MONTH', 3)).toBe('3 tháng');
  });
});

describe('status', () => {
  it('map trạng thái booking theo moodboard', () => {
    expect(statusView(BOOKING_STATUS, 'HOLD').tone).toBe('held');
    expect(statusView(BOOKING_STATUS, 'ACTIVE').tone).toBe('booked');
  });

  it('trạng thái lạ vẫn hiện được', () => {
    expect(statusView(BOOKING_STATUS, 'NEW_THING')).toEqual({ tone: 'inactive', label: 'NEW_THING' });
  });
});
