import { describe, expect, it } from 'vitest';
import { isoToVn, vnToIso } from './date-input';

describe('date-input', () => {
  it('đổi YYYY-MM-DD sang dd/mm/yyyy', () => {
    expect(isoToVn('2026-12-15')).toBe('15/12/2026');
    expect(isoToVn('')).toBe('');
  });

  it('đọc ngày kiểu Việt Nam, chấp nhận / . -', () => {
    expect(vnToIso('15/12/2026')).toBe('2026-12-15');
    expect(vnToIso('5.1.2027')).toBe('2027-01-05');
    expect(vnToIso(' 01-02-2027 ')).toBe('2027-02-01');
  });

  it('từ chối ngày không có thật hoặc sai dạng', () => {
    expect(vnToIso('31/02/2027')).toBeNull();
    expect(vnToIso('12/15')).toBeNull();
    expect(vnToIso('2026-12-15')).toBeNull();
  });
});
