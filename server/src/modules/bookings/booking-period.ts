import { PeriodUnit } from './booking.entity.js';

/**
 * Lịch thuê tính theo ngày giờ Việt Nam (UTC+7, không có giờ mùa hè):
 * một kỳ thuê bắt đầu lúc 00:00 giờ Việt Nam của ngày bắt đầu và kết thúc lúc 00:00 của ngày sau kỳ cuối.
 * Database lưu UTC, nên 00:00 ngày 01/03 giờ Việt Nam được lưu là 17:00 ngày 28/02 UTC.
 */
export const VN_OFFSET_MS = 7 * 60 * 60 * 1000;

/** Số kỳ tối đa cho một lần đặt, theo từng đơn vị. */
export const MAX_PERIOD_COUNT: Record<PeriodUnit, number> = {
  [PeriodUnit.DAY]: 90,
  [PeriodUnit.WEEK]: 52,
  [PeriodUnit.MONTH]: 24,
  [PeriodUnit.YEAR]: 3,
};

/** Đặt trước tối đa bao nhiêu ngày. */
export const MAX_DAYS_AHEAD = 365;

export interface CalendarDate {
  year: number;
  month: number; // 1..12
  day: number;
}

export function parseDate(value: string): CalendarDate {
  const [year, month, day] = value.split('-').map(Number);
  return { year, month, day };
}

export function formatDate(date: CalendarDate): string {
  const pad = (n: number, width = 2) => String(n).padStart(width, '0');
  return `${pad(date.year, 4)}-${pad(date.month)}-${pad(date.day)}`;
}

export function isValidDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const { year, month, day } = parseDate(value);
  return (
    month >= 1 && month <= 12 && day >= 1 && day <= daysInMonth(year, month)
  );
}

function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/** 00:00 giờ Việt Nam của một ngày, dưới dạng thời điểm UTC. */
export function startOfVnDay(date: CalendarDate): Date {
  return new Date(Date.UTC(date.year, date.month - 1, date.day) - VN_OFFSET_MS);
}

/** Ngày (giờ Việt Nam) của một thời điểm. */
export function vnDateOf(instant: Date): CalendarDate {
  const shifted = new Date(instant.getTime() + VN_OFFSET_MS);
  return {
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth() + 1,
    day: shifted.getUTCDate(),
  };
}

/**
 * Cộng `count` kỳ vào một ngày theo lịch. Cộng tháng / năm giữ nguyên ngày trong tháng,
 * tháng đích ngắn hơn thì lấy ngày cuối tháng: 31/01 + 1 tháng = 28/02 (29/02 năm nhuận).
 */
export function addPeriods(
  date: CalendarDate,
  unit: PeriodUnit,
  count: number,
): CalendarDate {
  if (unit === PeriodUnit.DAY || unit === PeriodUnit.WEEK) {
    const days = unit === PeriodUnit.DAY ? count : count * 7;
    const result = new Date(
      Date.UTC(date.year, date.month - 1, date.day + days),
    );
    return {
      year: result.getUTCFullYear(),
      month: result.getUTCMonth() + 1,
      day: result.getUTCDate(),
    };
  }
  const months = unit === PeriodUnit.MONTH ? count : count * 12;
  const zeroBased = date.month - 1 + months;
  const year = date.year + Math.floor(zeroBased / 12);
  const month = (zeroBased % 12) + 1;
  return { year, month, day: Math.min(date.day, daysInMonth(year, month)) };
}

export interface BookingWindow {
  startAt: Date;
  endAt: Date;
  /** Ngày kết thúc theo giờ Việt Nam (ngày cuối còn được dùng), để hiển thị. */
  lastDay: string;
}

export function bookingWindow(
  startDate: string,
  unit: PeriodUnit,
  count: number,
): BookingWindow {
  const start = parseDate(startDate);
  const end = addPeriods(start, unit, count);
  const endAt = startOfVnDay(end);
  return {
    startAt: startOfVnDay(start),
    endAt,
    lastDay: formatDate(vnDateOf(new Date(endAt.getTime() - 1))),
  };
}

/** Ngày hôm nay theo giờ Việt Nam, dạng YYYY-MM-DD. */
export function vnToday(now = new Date()): string {
  return formatDate(vnDateOf(now));
}

/** Số ngày giữa hai ngày YYYY-MM-DD (b - a). */
export function daysBetween(a: string, b: string): number {
  const toUtc = (d: CalendarDate) => Date.UTC(d.year, d.month - 1, d.day);
  return Math.round((toUtc(parseDate(b)) - toUtc(parseDate(a))) / 86_400_000);
}
