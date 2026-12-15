import { PeriodUnit } from './booking.entity.js';
import { depositFor } from './booking-pricing.js';

const prices = { priceHour: null, priceDay: 150_000, priceWeek: null, priceMonth: 2_500_000, priceYear: 27_000_000 };

describe('depositFor', () => {
  it('takes one month of rent for monthly bookings', () => {
    expect(depositFor(prices, PeriodUnit.MONTH, 2_500_000, 1)).toBe(2_500_000);
    expect(depositFor(prices, PeriodUnit.MONTH, 2_500_000, 2)).toBe(5_000_000);
  });

  it('uses the monthly price for yearly bookings, or a twelfth of the yearly price', () => {
    expect(depositFor(prices, PeriodUnit.YEAR, 27_000_000, 1)).toBe(2_500_000);
    expect(depositFor({ ...prices, priceMonth: null }, PeriodUnit.YEAR, 27_000_000, 1)).toBe(2_250_000);
    expect(depositFor({ ...prices, priceMonth: null }, PeriodUnit.YEAR, 25_000_500, 1)).toBe(2_084_000);
  });

  it('has no deposit for short stays or when turned off', () => {
    for (const unit of [PeriodUnit.HOUR, PeriodUnit.DAY, PeriodUnit.WEEK]) expect(depositFor(prices, unit, 150_000, 1)).toBe(0);
    expect(depositFor(prices, PeriodUnit.MONTH, 2_500_000, 0)).toBe(0);
  });
});
