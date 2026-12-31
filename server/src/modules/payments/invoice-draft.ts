import type { Booking } from '../bookings/booking.entity.js';
import type { User } from '../users/user.entity.js';
import { invoiceNumber } from './invoice-number.js';

/** Bản nháp hóa đơn của một booking vừa tạo, điền sẵn thông tin từ tài khoản khách. */
export function draftInvoice(
  booking: Pick<Booking, 'id' | 'totalAmount' | 'depositAmount'>,
  user: Pick<User, 'fullName' | 'email' | 'phone'>,
  now: Date,
) {
  return {
    bookingId: booking.id,
    invoiceNo: invoiceNumber(booking.id, now),
    amount: Number(booking.totalAmount) + Number(booking.depositAmount),
    depositAmount: Number(booking.depositAmount),
    issuedAt: null,
    paidAt: null,
    billingName: user.fullName,
    billingEmail: user.email,
    billingPhone: user.phone,
  };
}
