import { TZDate } from '@date-fns/tz';
import { addDays, format } from 'date-fns';
import type { PeriodUnit, Prices } from './api/types';
import { VN_TZ } from './format';

/** Số kỳ tối đa cho mỗi lần đặt, khớp backend (server/src/modules/bookings/booking-period.ts). */
export const MAX_PERIOD_COUNT: Record<PeriodUnit, number> = { HOUR: 12, DAY: 90, WEEK: 52, MONTH: 24, YEAR: 3 };

export const PERIOD_UNITS: PeriodUnit[] = ['DAY', 'WEEK', 'MONTH', 'YEAR'];

const PRICE_KEY: Record<PeriodUnit, keyof Prices> = { HOUR: 'hour', DAY: 'day', WEEK: 'week', MONTH: 'month', YEAR: 'year' };

/** Ngày hôm nay theo giờ Việt Nam, dạng YYYY-MM-DD. */
export function todayVn(now: Date = new Date()): string {
  return format(new TZDate(now.getTime(), VN_TZ), 'yyyy-MM-dd');
}

/** Cộng ngày vào chuỗi YYYY-MM-DD. */
export function addDaysIso(date: string, days: number): string {
  const [y, m, d] = date.split('-').map(Number);
  return format(addDays(new Date(y, m - 1, d), days), 'yyyy-MM-dd');
}

export function priceFor(prices: Prices, unit: PeriodUnit): number | null {
  return prices[PRICE_KEY[unit]];
}

/** Giá ước tính = đơn giá × số kỳ (giá chính thức lấy từ POST /bookings/quote khi đặt). */
export function estimateTotal(prices: Prices, unit: PeriodUnit, count: number): number | null {
  const unitPrice = priceFor(prices, unit);
  return unitPrice === null ? null : unitPrice * count;
}

/** Đơn vị có bán ít nhất ở một trong các bảng giá. */
export function sellableUnits(...priceLists: Prices[]): PeriodUnit[] {
  return PERIOD_UNITS.filter((unit) => priceLists.some((prices) => priceFor(prices, unit) !== null));
}

/** Giá thấp nhất theo một đơn vị trong nhiều bảng giá (vd. "từ 100.000 ₫/ngày"). */
export function lowestPrice(priceLists: Prices[], unit: PeriodUnit): number | null {
  const values = priceLists.map((prices) => priceFor(prices, unit)).filter((v): v is number => v !== null);
  return values.length ? Math.min(...values) : null;
}
