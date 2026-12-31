import { ForbiddenException } from '@nestjs/common';
import { PeriodUnit } from '../bookings/booking.entity.js';
import { bookingWindow } from '../bookings/booking-period.js';
import { UserRole, type User } from '../users/user.entity.js';
import type { StaffInvoicesQuery } from './payments.schemas.js';

/** Tình trạng tiền của hóa đơn, suy ra từ booking và các lần thanh toán. */
export enum InvoiceStatus {
  /** Bản nháp: khách còn sửa được thông tin xuất hóa đơn. */
  DRAFT = 'DRAFT',
  /** Khách đã chốt, chờ thanh toán. */
  UNPAID = 'UNPAID',
  /** Booking bị hủy hoặc hết giữ chỗ khi chưa trả tiền. */
  VOID = 'VOID',
  /** Đã thu, booking còn hiệu lực hoặc đã kết thúc bình thường. */
  PAID = 'PAID',
  /** Booking đã hủy nhưng tiền chưa hoàn cho khách. */
  REFUND_DUE = 'REFUND_DUE',
  /** Booking đã hủy và đã ghi nhận hoàn tiền. */
  REFUNDED = 'REFUNDED',
}

export interface StaffInvoiceResponse {
  id: number;
  invoiceNo: string;
  /** Tổng đã thu: tiền thuê + cọc. */
  amount: number;
  rentAmount: number;
  depositAmount: number;
  issuedAt: Date;
  status: InvoiceStatus;
  user: { id: number; email: string; fullName: string };
  booking: {
    id: number;
    building: { id: number; name: string };
    floor: { id: number; name: string };
    room: { id: number; name: string };
    /** null khi thuê nguyên phòng. */
    seat: { id: number; code: string } | null;
  };
}

export interface InvoiceTotals {
  amount: number;
  rentAmount: number;
  depositAmount: number;
}

/** Cần alias i (invoices) và b (bookings). DATETIME lưu theo UTC nên so với UTC_TIMESTAMP. */
export const INVOICE_STATUS_SQL = `CASE
  WHEN b.status = 'CANCELLED' AND EXISTS (SELECT 1 FROM payments p WHERE p.booking_id = b.id AND p.status = 'SUCCESS') THEN 'REFUND_DUE'
  WHEN b.status = 'CANCELLED' AND (i.paid_at IS NOT NULL
    OR EXISTS (SELECT 1 FROM payments p WHERE p.booking_id = b.id AND p.status = 'REFUNDED')) THEN 'REFUNDED'
  WHEN i.paid_at IS NOT NULL THEN 'PAID'
  WHEN b.status = 'CANCELLED' OR b.hold_expires_at IS NULL OR b.hold_expires_at <= UTC_TIMESTAMP(3) THEN 'VOID'
  WHEN i.issued_at IS NULL THEN 'DRAFT'
  ELSE 'UNPAID' END`;

export const INVOICE_FROM_SQL = `FROM invoices i
  JOIN bookings b ON b.id = i.booking_id
  JOIN users u ON u.id = b.user_id
  JOIN rooms r ON r.id = b.room_id
  JOIN floors f ON f.id = r.floor_id
  JOIN buildings bd ON bd.id = f.building_id
  LEFT JOIN seats s ON s.id = b.seat_id`;

/**
 * Điều kiện lọc danh sách hóa đơn. Manager luôn bị giới hạn trong tòa mình quản lý,
 * kể cả khi gửi buildingId của tòa khác.
 */
export function invoiceFilter(
  viewer: Pick<User, 'id' | 'role'>,
  query: StaffInvoicesQuery,
): { where: string; params: unknown[] } {
  // Khu quản lý chỉ tính hóa đơn đã thu tiền; bản nháp và hóa đơn chưa trả là việc của khách.
  const where: string[] = ['i.paid_at IS NOT NULL'];
  const params: unknown[] = [];
  if (viewer.role === UserRole.MANAGER) {
    where.push('bd.manager_id = ?');
    params.push(viewer.id);
  } else if (viewer.role !== UserRole.ADMIN) {
    throw new ForbiddenException('Chỉ Admin và Manager xem được danh sách này');
  }
  if (query.buildingId) {
    where.push('bd.id = ?');
    params.push(query.buildingId);
  }
  if (query.status) {
    where.push(`${INVOICE_STATUS_SQL} = ?`);
    params.push(query.status);
  }
  if (query.from) {
    where.push('i.issued_at >= ?');
    params.push(bookingWindow(query.from, PeriodUnit.DAY, 1).startAt);
  }
  if (query.to) {
    where.push('i.issued_at < ?');
    params.push(bookingWindow(query.to, PeriodUnit.DAY, 1).endAt);
  }
  if (query.q) {
    where.push('(i.invoice_no LIKE ? OR u.email LIKE ? OR u.full_name LIKE ?)');
    const like = `%${query.q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
    params.push(like, like, like);
  }
  return { where: where.join(' AND '), params };
}

export function toStaffInvoice(
  row: Record<string, unknown>,
): StaffInvoiceResponse {
  const amount = Number(row.amount);
  const depositAmount = Number(row.depositAmount);
  return {
    id: Number(row.id),
    invoiceNo: String(row.invoiceNo),
    amount,
    rentAmount: amount - depositAmount,
    depositAmount,
    issuedAt: row.issuedAt as Date,
    status: row.status as InvoiceStatus,
    user: {
      id: Number(row.userId),
      email: String(row.userEmail),
      fullName: String(row.userFullName),
    },
    booking: toInvoicePlace(row),
  };
}

/** Booking và chỗ của một dòng hóa đơn. */
export function toInvoicePlace(row: Record<string, unknown>): StaffInvoiceResponse['booking'] {
  return {
    id: Number(row.bookingId),
    building: { id: Number(row.buildingId), name: String(row.buildingName) },
    floor: { id: Number(row.floorId), name: String(row.floorName) },
    room: { id: Number(row.roomId), name: String(row.roomName) },
    seat: row.seatId === null ? null : { id: Number(row.seatId), code: String(row.seatCode) },
  };
}
