/** Khung giờ mở cửa cho thuê theo giờ, khớp backend (server/src/modules/bookings/booking-period.ts): 08–12 và 13–21. */
export const HOURLY_SLOTS: readonly number[] = [8, 9, 10, 11, 13, 14, 15, 16, 17, 18, 19, 20];

/** Một booking theo giờ là một khoảng giờ liền nhau: từ start:00, count giờ. */
export interface HourBlock {
  start: number;
  count: number;
}

const MAX_HOURS = 12;

/** Các giờ trong khoảng [from, to]; null nếu có giờ ngoài giờ mở cửa (vd. qua giờ nghỉ trưa) hoặc không trống. */
function span(from: number, to: number, isFree: (hour: number) => boolean): HourBlock | null {
  for (let h = from; h <= to; h++) {
    if (!HOURLY_SLOTS.includes(h) || !isFree(h)) return null;
  }
  const count = to - from + 1;
  return count <= MAX_HOURS ? { start: from, count } : null;
}

/**
 * Bấm một ô giờ: chưa chọn thì chọn 1 giờ; bấm sau khoảng đang chọn thì kéo dài tới giờ đó,
 * bấm trước thì mở rộng về trước, miễn các giờ ở giữa đều trống và không qua giờ nghỉ trưa.
 * Bấm trong khoảng thì thu ngắn lại tới giờ đó; bấm lại ô duy nhất đang chọn thì bỏ chọn.
 */
export function pickHour(current: HourBlock | null, hour: number, isFree: (hour: number) => boolean): HourBlock | null {
  if (!isFree(hour)) return current;
  if (!current) return { start: hour, count: 1 };
  const end = current.start + current.count - 1;
  if (hour === current.start && current.count === 1) return null;
  if (hour > end) return span(current.start, hour, isFree) ?? { start: hour, count: 1 };
  if (hour < current.start) return span(hour, end, isFree) ?? { start: hour, count: 1 };
  return { start: current.start, count: hour - current.start + 1 };
}

/** Khoảng giờ còn nằm trọn trong giờ mở cửa và đều trống. */
export function blockFree(block: HourBlock, isFree: (hour: number) => boolean): boolean {
  return span(block.start, block.start + block.count - 1, isFree) !== null;
}

/** 8 -> "08:00" */
export function hourLabel(hour: number): string {
  return `${String(hour).padStart(2, '0')}:00`;
}

/** { start: 8, count: 2 } -> "08:00–10:00" */
export function blockLabel(block: HourBlock): string {
  return `${hourLabel(block.start)}–${hourLabel(block.start + block.count)}`;
}
