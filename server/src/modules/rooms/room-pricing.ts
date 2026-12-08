import type { PricesInput } from './rooms.schemas.js';

/** Bảng giá 4 mức trả về cho client (VND, null = không bán theo kỳ này). */
export interface Prices {
  day: number | null;
  week: number | null;
  month: number | null;
  year: number | null;
}

/** Các cột giá chung của rooms và seats. */
export interface PriceColumns {
  priceDay: number | null;
  priceWeek: number | null;
  priceMonth: number | null;
  priceYear: number | null;
}

export function toPrices(row: PriceColumns): Prices {
  return {
    day: row.priceDay,
    week: row.priceWeek,
    month: row.priceMonth,
    year: row.priceYear,
  };
}

/** Ghép giá gửi lên vào giá đang có: mức nào không gửi thì giữ nguyên. */
export function mergePrices(
  current: PriceColumns,
  changes: PricesInput | undefined,
): PriceColumns {
  return {
    priceDay: changes?.day !== undefined ? changes.day : current.priceDay,
    priceWeek: changes?.week !== undefined ? changes.week : current.priceWeek,
    priceMonth:
      changes?.month !== undefined ? changes.month : current.priceMonth,
    priceYear: changes?.year !== undefined ? changes.year : current.priceYear,
  };
}

export const NO_PRICES: PriceColumns = {
  priceDay: null,
  priceWeek: null,
  priceMonth: null,
  priceYear: null,
};

export function hasAnyPrice(row: PriceColumns): boolean {
  return [row.priceDay, row.priceWeek, row.priceMonth, row.priceYear].some(
    (p) => p !== null,
  );
}
