import { PeriodUnit } from './booking.entity.js';
import { depositFor, minHoursFor, rentalTotal } from './booking-pricing.js';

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

describe('rentalTotal', () => {
  it('multiplies the unit price for non-hourly periods', () => {
    expect(rentalTotal(PeriodUnit.MONTH, 2_500_000, 3)).toBe(7_500_000);
    expect(rentalTotal(PeriodUnit.DAY, 150_000, 10)).toBe(1_500_000);
  });

  it('matches the 2026 price list for sessions and full days', () => {
    expect(rentalTotal(PeriodUnit.HOUR, 150_000, 3)).toBe(450_000);
    expect(rentalTotal(PeriodUnit.HOUR, 150_000, 4)).toBe(510_000);
    expect(rentalTotal(PeriodUnit.HOUR, 150_000, 8)).toBe(900_000);
    expect(rentalTotal(PeriodUnit.HOUR, 220_000, 4)).toBe(750_000);
    expect(rentalTotal(PeriodUnit.HOUR, 220_000, 8)).toBe(1_320_000);
    expect(rentalTotal(PeriodUnit.HOUR, 350_000, 4)).toBe(1_190_000);
    expect(rentalTotal(PeriodUnit.HOUR, 350_000, 8)).toBe(2_100_000);
    expect(rentalTotal(PeriodUnit.HOUR, 900_000, 8)).toBe(5_400_000);
  });

  it('requires 2 hours for the hall only', () => {
    expect(minHoursFor('HALL')).toBe(2);
    expect(minHoursFor('MEETING')).toBe(1);
  });
});
