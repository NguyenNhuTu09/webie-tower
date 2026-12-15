import Link from 'next/link';
import { Card, CardBody, CardHeader, PriceTag, StatusBadge } from '@/components/ui';
import type { Booking } from '@/lib/api';
import { bookingRange, bookingStatusView } from '@/lib/booking';
import { formatDateTime, formatPeriod, perPeriod } from '@/lib/format';

/** Thông tin chính của một booking, dùng cho trang của khách và trang quản lý. */
export function BookingSummary({
  booking,
  showTenant = false,
  bookingHref,
}: {
  booking: Booking;
  showTenant?: boolean;
  /** Đường dẫn tới một booking khác (vd. booking được gia hạn từ đó) */
  bookingHref?: (id: number) => string;
}) {
  const range = bookingRange(booking);
  const rows: Array<[string, React.ReactNode]> = [
    ['Tòa nhà', booking.building.name],
    ['Tầng · Phòng', `${booking.floor.name} · ${booking.room.name}`],
    ['Chỗ', booking.seat ? `Ghế ${booking.seat.code}` : 'Nguyên phòng'],
    ['Thời gian', `${range.first} – ${range.last}`],
    ['Kỳ thuê', formatPeriod(booking.periodUnit, booking.periodCount)],
    [
      'Đơn giá',
      <span key="u">
        <PriceTag amount={booking.unitPrice} />
        <span className="text-sm text-muted">{perPeriod(booking.periodUnit)}</span>
      </span>,
    ],
    ['Tạo lúc', formatDateTime(booking.createdAt)],
  ];
  if (showTenant) rows.unshift(['Khách thuê', `${booking.user.fullName} (${booking.user.email})`]);
  if (booking.renewedFromId) {
    const from = `#${booking.renewedFromId}`;
    rows.push([
      'Gia hạn từ',
      bookingHref ? (
        <Link key="r" href={bookingHref(booking.renewedFromId)} className="text-teal hover:underline">
          Booking {from}
        </Link>
      ) : (
        from
      ),
    ]);
  }
  if (booking.cancelledAt) rows.push(['Hủy lúc', formatDateTime(booking.cancelledAt)]);
  if (booking.cancelReason) rows.push(['Lý do hủy', booking.cancelReason]);
  if (booking.depositAmount > 0) {
    rows.push([
      'Hoàn cọc',
      booking.depositRefundedAt
        ? `Đã hoàn ${formatDateTime(booking.depositRefundedAt)}${booking.depositRefundNote ? ` · ${booking.depositRefundNote}` : ''}`
        : 'Hoàn lại khi kết thúc hợp đồng',
    ]);
  }

  return (
    <Card>
      <CardHeader title="Chi tiết" actions={<StatusBadge status={bookingStatusView(booking)} />} />
      <CardBody>
        <dl className="divide-y divide-line text-sm">
          {rows.map(([label, value]) => (
            <div key={label} className="grid grid-cols-[8rem_1fr] gap-3 py-2.5">
              <dt className="text-muted">{label}</dt>
              <dd className="text-ink">{value}</dd>
            </div>
          ))}
        </dl>
        {booking.depositAmount > 0 && (
          <dl className="mt-4 space-y-1.5 border-t border-line pt-4 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted">Tiền thuê</dt>
              <dd><PriceTag amount={booking.totalAmount} /></dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted">Tiền cọc</dt>
              <dd><PriceTag amount={booking.depositAmount} /></dd>
            </div>
          </dl>
        )}
        <div className="mt-4 flex items-end justify-between border-t border-line pt-4">
          <span className="text-sm text-muted">{booking.depositAmount > 0 ? 'Tổng thanh toán' : 'Tổng tiền'}</span>
          <PriceTag amount={booking.payableAmount} className="font-display text-2xl" />
        </div>
      </CardBody>
    </Card>
  );
}
