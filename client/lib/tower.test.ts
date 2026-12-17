import { describe, expect, it } from 'vitest';
import { compactVnd, floorCode, lowestPrice, roofFloorNumber } from './tower';

const prices = (p: Partial<Record<'hour' | 'day' | 'week' | 'month' | 'year', number>>) => ({ hour: null, day: null, week: null, month: null, year: null, ...p });

describe('tower helpers', () => {
  it('formats compact VND', () => {
    expect(compactVnd(150000)).toBe('150k');
    expect(compactVnd(1500000)).toBe('1,5 tr');
    expect(compactVnd(42000000)).toBe('42 tr');
    expect(compactVnd(12500000)).toBe('12,5 tr');
  });

  it('codes floors', () => {
    expect(floorCode(8, true)).toBe('RF');
    expect(floorCode(7, false)).toBe('07');
    expect(floorCode(-1, false)).toBe('B1');
  });

  it('finds the rooftop only when the top floor is not bookable', () => {
    expect(roofFloorNumber([{ floorNumber: 8, isBookable: false }, { floorNumber: 7, isBookable: true }])).toBe(8);
    expect(roofFloorNumber([{ floorNumber: 8, isBookable: true }])).toBeNull();
  });

  it('takes the cheapest price of the smallest unit sold', () => {
    expect(lowestPrice([prices({ hour: 350000 }), prices({ hour: 150000, day: 900000 })])).toEqual({ amount: 150000, unit: 'HOUR' });
    expect(lowestPrice([prices({ month: 22000000 }), prices({ month: 12000000 })])).toEqual({ amount: 12000000, unit: 'MONTH' });
    expect(lowestPrice([prices({})])).toBeNull();
  });
});
