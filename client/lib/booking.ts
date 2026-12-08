import type { Booking } from './api/types';
import { formatDate } from './format';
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

/** Ngày đầu và ngày cuối (tính cả ngày cuối) theo giờ Việt Nam. endAt là 00:00 của ngày sau ngày cuối. */
export function bookingRange(booking: Pick<Booking, 'startAt' | 'endAt'>): { first: string; last: string } {
  return {
    first: formatDate(booking.startAt),
    last: formatDate(new Date(new Date(booking.endAt).getTime() - 1)),
  };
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
