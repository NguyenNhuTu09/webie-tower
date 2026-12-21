import { PeriodUnit } from './booking.entity.js';
import type { PriceColumns } from '../rooms/room-pricing.js';

/** Giá một kỳ theo đơn vị; null = không bán theo đơn vị này. */
export function unitPriceFor(
  prices: PriceColumns,
  unit: PeriodUnit,
): number | null {
  switch (unit) {
    case PeriodUnit.HOUR:
      return prices.priceHour;
    case PeriodUnit.DAY:
      return prices.priceDay;
    case PeriodUnit.WEEK:
      return prices.priceWeek;
    case PeriodUnit.MONTH:
      return prices.priceMonth;
    case PeriodUnit.YEAR:
      return prices.priceYear;
  }
}

/**
 * Tiền cọc cho booking dài hạn: `months` tháng tiền thuê. Thuê theo tháng lấy giá một kỳ;
 * thuê theo năm lấy giá tháng của chỗ đó, không bán theo tháng thì lấy 1/12 giá năm (làm tròn lên nghìn đồng).
 * Thuê theo giờ / ngày / tuần không cọc.
 */
export function depositFor(
  prices: PriceColumns,
  unit: PeriodUnit,
  unitPrice: number,
  months: number,
): number {
  if (months <= 0) return 0;
  if (unit === PeriodUnit.MONTH) return unitPrice * months;
  if (unit === PeriodUnit.YEAR) {
    const monthly = prices.priceMonth ?? Math.ceil(unitPrice / 12 / 1000) * 1000;
    return monthly * months;
  }
  return 0;
}

/** Giảm giá khi đặt theo giờ một mạch dài: từ 4 giờ (một buổi) và từ 8 giờ (cả ngày). Khớp client/lib/period.ts. */
export const HOURLY_TIERS = [
  { minHours: 8, discount: 0.25 },
  { minHours: 4, discount: 0.15 },
] as const;

/**
 * Tiền thuê của cả booking: đơn giá × số kỳ. Riêng thuê theo giờ, đặt từ 4 giờ giảm 15%, từ 8 giờ giảm 25%,
 * làm tròn tới 10.000 ₫ (bảng giá 2026: phòng họp Nhỏ 150.000/giờ → 510.000/buổi, 900.000/ngày).
 */
export function rentalTotal(unit: PeriodUnit, unitPrice: number, count: number): number {
  const full = unitPrice * count;
  if (unit !== PeriodUnit.HOUR) return full;
  const tier = HOURLY_TIERS.find((t) => count >= t.minHours);
  if (!tier) return full;
  return Math.round((full * (1 - tier.discount)) / 10_000) * 10_000;
}

/** Số giờ tối thiểu mỗi lần đặt theo giờ: hội trường 2 giờ, còn lại 1 giờ. */
export function minHoursFor(roomType: string): number {
  return roomType === 'HALL' ? 2 : 1;
}
