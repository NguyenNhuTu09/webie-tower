import { TZDate } from '@date-fns/tz';
import { format } from 'date-fns';
import type { BookingRequest } from './api/bookings';
import type { Booking, PeriodUnit } from './api/types';
import { formatDate, VN_TZ } from './format';
import { BOOKING_STATUS, statusView, type StatusView } from './status';

const OPEN = ['HOLD', 'PENDING_PAYMENT'];

/** Đang giữ chỗ / chờ thanh toán và chưa quá hạn giữ chỗ. */
export function isOpenHold(booking: Pick<Booking, 'status' | 'holdExpired'>): boolean {
  return OPEN.includes(booking.status) && !booking.holdExpired;
}

/** Khách tự hủy được khi booking còn đang giữ chỗ (backend chặn hủy booking đã thanh toán). */
export function canSelfCancel(booking: Pick<Booking, 'status' | 'holdExpired'>): boolean {
  return isOpenHold(booking);
}

/** Trạng thái hiển thị; giữ chỗ đã quá hạn hiện "Hết hạn giữ chỗ" dù job dọn dẹp chưa chạy. */
export function bookingStatusView(booking: Pick<Booking, 'status' | 'holdExpired'>): StatusView {
  if (OPEN.includes(booking.status) && booking.holdExpired) return { tone: 'ended', label: 'Hết hạn giữ chỗ' };
  return statusView(BOOKING_STATUS, booking.status);
}

/** "Webie Tower · Tầng 1 · Open Space A · Ghế A-05" */
export function bookingPlace(booking: Pick<Booking, 'building' | 'floor' | 'room' | 'seat'>): string {
  const seat = booking.seat ? `Ghế ${booking.seat.code}` : 'Nguyên phòng';
  return `${booking.building.name} · ${booking.floor.name} · ${booking.room.name} · ${seat}`;
}

/** Mã ngắn cho ô mã đầu dòng: mã ghế, hoặc chữ cái đầu của tên phòng khi thuê nguyên phòng ("Phòng họp Lớn" -> "PL"). */
export function placeCode(booking: Pick<Booking, 'room' | 'seat'>): string {
  if (booking.seat) return booking.seat.code;
  const words = booking.room.name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return '?';
  const first = words[0][0];
  const last = words.length > 1 ? words[words.length - 1][0] : (words[0][1] ?? '');
  return `${first}${last}`.toUpperCase();
}

/**
 * Ngày đầu và ngày cuối (tính cả ngày cuối) theo giờ Việt Nam. endAt là 00:00 của ngày sau ngày cuối.
 * `text` để hiển thị: "17/12/2026 – 16/01/2027", thuê theo giờ thì "17/12/2026, 08:00–10:00".
 */
export function bookingRange(booking: Pick<Booking, 'startAt' | 'endAt'> & { periodUnit?: PeriodUnit }): { first: string; last: string; text: string } {
  const first = formatDate(booking.startAt);
  const last = formatDate(new Date(new Date(booking.endAt).getTime() - 1));
  const text = booking.periodUnit === 'HOUR' ? `${first}, ${formatTime(booking.startAt)}–${formatTime(booking.endAt)}` : `${first} – ${last}`;
  return { first, last, text };
}

/** "08:00" theo giờ Việt Nam */
function formatTime(value: string): string {
  return format(new TZDate(new Date(value).getTime(), VN_TZ), 'HH:mm');
}

/** Số giây còn lại đến hạn giữ chỗ (0 nếu đã hết hoặc không có). */
export function holdSecondsLeft(holdExpiresAt: string | null, now: number = Date.now()): number {
  if (!holdExpiresAt) return 0;
  return Math.max(0, Math.floor((new Date(holdExpiresAt).getTime() - now) / 1000));
}

/** 754 -> "12:34" */
export function formatCountdown(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

/** Gia hạn được khi booking đang thuê (backend còn chặn nếu đã có lần gia hạn đang mở). */
export function canRenew(booking: Pick<Booking, 'status'>): boolean {
  return booking.status === 'ACTIVE';
}

/**
 * Yêu cầu báo giá cho lần gia hạn: cùng ghế / phòng, bắt đầu từ ngày booking cũ kết thúc
 * (endAt là 00:00 giờ Việt Nam của ngày đó), giống cách backend tạo booking gia hạn.
 */
export function renewalRequest(
  booking: Pick<Booking, 'bookingType' | 'room' | 'seat' | 'endAt'>,
  periodUnit: PeriodUnit,
  periodCount: number,
): BookingRequest {
  return {
    bookingType: booking.bookingType,
    roomId: booking.room.id,
    ...(booking.seat && { seatId: booking.seat.id }),
    startDate: format(new TZDate(new Date(booking.endAt).getTime(), VN_TZ), 'yyyy-MM-dd'),
    periodUnit,
    periodCount,
  };
}

/** Tên đơn vị kỳ thuê viết hoa đầu, cho ô chọn. */
export const UNIT_NAMES: Record<PeriodUnit, string> = { HOUR: 'Giờ', DAY: 'Ngày', WEEK: 'Tuần', MONTH: 'Tháng', YEAR: 'Năm' };
