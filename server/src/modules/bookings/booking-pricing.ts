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
