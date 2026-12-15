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
