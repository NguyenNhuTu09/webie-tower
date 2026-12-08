import { describe, expect, it } from 'vitest';
import { periodsBetween, resolveRange } from './dashboard.service.js';

describe('resolveRange', () => {
  // 2026-12-08 01:00 giờ VN = 2026-12-07 18:00 UTC.
  const now = new Date('2026-12-07T18:00:00Z');

  it('mặc định từ đầu tháng (giờ VN) đến hôm nay', () => {
    const range = resolveRange(undefined, undefined, now);
    expect(range.from).toBe('2026-12-01');
    expect(range.to).toBe('2026-12-08');
    expect(range.startAt.toISOString()).toBe('2026-11-30T17:00:00.000Z');
    expect(range.endAt.toISOString()).toBe('2026-12-08T17:00:00.000Z');
  });

  it('từ chối from sau to và khoảng quá dài', () => {
    expect(() => resolveRange('2026-12-10', '2026-12-01', now)).toThrow();
    expect(() => resolveRange('2020-01-01', '2026-12-01', now)).toThrow();
  });
});

describe('periodsBetween', () => {
  it('liệt kê từng ngày, qua cả ranh giới tháng', () => {
    expect(periodsBetween('2026-11-29', '2026-12-02', 'day')).toEqual([
      '2026-11-29',
      '2026-11-30',
      '2026-12-01',
      '2026-12-02',
    ]);
  });

  it('liệt kê từng tháng, kể cả khi from không phải ngày 1 và qua năm mới', () => {
    expect(periodsBetween('2026-11-30', '2027-02-01', 'month')).toEqual([
      '2026-11',
      '2026-12',
      '2027-01',
      '2027-02',
    ]);
  });
});
