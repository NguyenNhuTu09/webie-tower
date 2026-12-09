import { describe, expect, it } from 'vitest';
import { compactVnd, daysLeft, formatPercent, periodLabel, periodLongLabel, presetRange } from './dashboard';

describe('dashboard', () => {
  it('khoảng ngày chọn nhanh theo giờ Việt Nam', () => {
    expect(presetRange('month', '2026-12-09')).toEqual({ from: '2026-12-01', to: '2026-12-09' });
    expect(presetRange('last-month', '2026-12-09')).toEqual({ from: '2026-11-01', to: '2026-11-30' });
    expect(presetRange('last-month', '2027-01-15')).toEqual({ from: '2026-12-01', to: '2026-12-31' });
    expect(presetRange('last-month', '2028-03-02')).toEqual({ from: '2028-02-01', to: '2028-02-29' });
    expect(presetRange('30d', '2026-12-09')).toEqual({ from: '2026-11-10', to: '2026-12-09' });
    expect(presetRange('year', '2026-12-09')).toEqual({ from: '2026-01-01', to: '2026-12-09' });
  });

  it('định dạng số', () => {
    expect(formatPercent(0.4567)).toBe('45,7%');
    expect(formatPercent(0)).toBe('0%');
    expect(compactVnd(2_500_000)).toBe('2,5 tr');
    expect(compactVnd(1_200_000_000)).toBe('1,2 tỷ');
    expect(compactVnd(800_000)).toBe('800 k');
    expect(compactVnd(0)).toBe('0');
  });

  it('nhãn kỳ', () => {
    expect(periodLabel('2026-03')).toBe('T3');
    expect(periodLabel('2026-03-07')).toBe('7/3');
    expect(periodLongLabel('2026-03')).toBe('Tháng 3/2026');
    expect(periodLongLabel('2026-03-07')).toBe('07/03/2026');
  });

  it('số ngày còn lại', () => {
    const now = new Date('2026-12-09T03:00:00Z');
    expect(daysLeft('2026-12-09T17:00:00Z', now)).toBe(1);
    expect(daysLeft('2026-12-15T17:00:00Z', now)).toBe(7);
    expect(daysLeft('2026-12-01T17:00:00Z', now)).toBe(0);
  });
});
