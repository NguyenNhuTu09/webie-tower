'use client';

import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useState } from 'react';
import { useAuth } from '@/components/auth/auth-provider';
import { DepositCard } from '@/components/admin/deposit-card';
import { MarkRefundedDialog } from '@/components/admin/mark-refunded-dialog';
import { BookingSummary } from '@/components/bookings/booking-summary';
import { CancelBookingDialog } from '@/components/bookings/cancel-booking-dialog';
import { PaymentHistory } from '@/components/bookings/payment-history';
import { Button, buttonClass, Card, CardBody, CardHeader, EmptyState, ErrorState, PageHeader, PriceTag, Skeleton } from '@/components/ui';
import { ApiError, bookingsApi, errorMessage, type Booking, type Payment } from '@/lib/api';
import { isOpenHold } from '@/lib/booking';
import { formatDateTime } from '@/lib/format';
import { queryKeys } from '@/lib/query-keys';

/** /admin/bookings/[id]: chi tiết booking cho Admin / Manager của tòa: hủy, hoàn tiền, hóa đơn. */
export function BookingAdminDetail() {
  const params = useParams<{ id: string }>();
  const id = Number(params.id);
  const valid = Number.isInteger(id) && id > 0;
  const { user } = useAuth();
  const [cancelOpen, setCancelOpen] = useState(false);
  const [refunding, setRefunding] = useState<Payment | null>(null);
  const { data: booking, isPending, error, refetch } = useQuery({
    queryKey: queryKeys.bookings.detail(id),
    queryFn: ({ signal }) => bookingsApi.getBooking(id, signal),
    enabled: valid,
  });

  if (!valid || (error instanceof ApiError && error.status === 404)) {
    return (
      <EmptyState
        title="Không tìm thấy booking"
        description="Booking không tồn tại hoặc không thuộc tòa bạn quản lý."
        action={
          <Link href="/admin/bookings" className={buttonClass({ size: 'sm' })}>
            Về danh sách booking
          </Link>
        }
      />
    );
  }
  if (error) return <ErrorState message={errorMessage(error)} onRetry={() => refetch()} />;
  if (isPending || !user) return <Skeleton className="h-96 w-full rounded-card" />;

  const isAdmin = user.role === 'ADMIN';
  const cancellable = booking.status !== 'CANCELLED' && booking.status !== 'EXPIRED';
  const place = booking.seat ? `Ghế ${booking.seat.code}` : 'Nguyên phòng';

  return (
    <>
      <PageHeader
        title={`#${booking.id} · ${place} · ${booking.room.name}`}
        description={
          <Link href="/admin/bookings" className="hover:text-navy">
            ← Booking · {booking.building.name}
          </Link>
        }
      />
      <div className="grid max-w-6xl grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="space-y-4 lg:order-2">
          <StateCard booking={booking} onCancel={() => setCancelOpen(true)} cancellable={cancellable} />
          {booking.depositAmount > 0 && <DepositCard booking={booking} />}
          <Card>
            <CardHeader title="Khách thuê" />
            <CardBody className="space-y-3 text-sm">
              <div>
                <p className="font-medium text-ink">{booking.user.fullName}</p>
                <a href={`mailto:${booking.user.email}`} className="text-teal hover:underline">
                  {booking.user.email}
                </a>
              </div>
              <div className="flex flex-wrap gap-x-4 gap-y-1">
                <Link href={`/admin/bookings?userId=${booking.userId}`} className="font-medium text-navy hover:underline">
                  Booking khác của khách
                </Link>
                {isAdmin && (
                  <Link href={`/admin/users/${booking.userId}`} className="font-medium text-navy hover:underline">
                    Hồ sơ tài khoản
                  </Link>
                )}
              </div>
            </CardBody>
          </Card>
          <Card>
            <CardHeader title="Vị trí" />
            <CardBody className="space-y-1 text-sm">
              <Link href={`/admin/buildings/${booking.building.id}`} className="block font-medium text-navy hover:underline">
                {booking.building.name}
              </Link>
              <Link href={`/admin/rooms/${booking.room.id}`} className="block text-navy hover:underline">
                {booking.floor.name} · {booking.room.name}
              </Link>
              <Link href={`/admin/bookings?roomId=${booking.room.id}`} className="block pt-1 text-muted hover:text-navy">
                Các booking khác của phòng này
              </Link>
            </CardBody>
          </Card>
        </div>
        <div className="space-y-6 lg:order-1">
          <BookingSummary booking={booking} showTenant bookingHref={(target) => `/admin/bookings/${target}`} />
          <PaymentHistory bookingId={booking.id} onMarkRefunded={setRefunding} />
        </div>
      </div>
      <CancelBookingDialog
        booking={booking}
        open={cancelOpen}
        onClose={() => setCancelOpen(false)}
        description={
          booking.status === 'ACTIVE'
            ? 'Khách đã thanh toán. Sau khi hủy, chỗ được trả lại và lần thanh toán sẽ được đánh dấu cần hoàn tiền.'
            : 'Chỗ sẽ được trả lại để người khác đặt. Khách sẽ thấy lý do hủy trong booking của họ.'
        }
      />
      {refunding && <MarkRefundedDialog key={refunding.id} payment={refunding} onClose={() => setRefunding(null)} />}
    </>
  );
}

function StateCard({ booking, cancellable, onCancel }: { booking: Booking; cancellable: boolean; onCancel: () => void }) {
  const open = isOpenHold(booking);
  let tone = 'border-line';
  let title: string;
  let body: string;
  if (booking.status === 'ACTIVE') {
    tone = 'border-teal/40 bg-teal-50';
    title = 'Đang có hiệu lực';
    body = 'Khách đã thanh toán. Hủy booking này nghĩa là phải hoàn tiền cho khách.';
  } else if (open) {
    tone = 'border-amber bg-amber-50';
    title = booking.status === 'PENDING_PAYMENT' ? 'Khách đang thanh toán' : 'Đang giữ chỗ';
    body = `Giữ chỗ đến ${formatDateTime(booking.holdExpiresAt!)}. Quá hạn mà chưa trả tiền thì chỗ tự được nhả.`;
  } else if (booking.status === 'CANCELLED') {
    title = 'Đã hủy';
    body = booking.cancelledAt ? `Hủy lúc ${formatDateTime(booking.cancelledAt)}.` : 'Booking đã bị hủy.';
  } else if (booking.status === 'EXPIRED') {
    title = 'Đã hết hạn';
    body = 'Booking đã dùng hết thời gian thuê.';
  } else {
    title = 'Hết hạn giữ chỗ';
    body = 'Khách không thanh toán kịp nên chỗ đã được nhả.';
  }

  return (
    <Card className={tone}>
      <CardBody className="space-y-3">
        <div className="flex items-baseline justify-between gap-3">
          <p className={booking.status === 'ACTIVE' ? 'text-sm font-semibold text-teal' : open ? 'text-sm font-semibold text-amber-deep' : 'text-sm font-semibold text-ink'}>
            {title}
          </p>
          <PriceTag amount={booking.payableAmount} className="font-semibold" />
        </div>
        <p className="text-sm text-muted">{body}</p>
        {cancellable && (
          <Button variant="danger" size="sm" className="w-full" onClick={onCancel}>
            Hủy booking
          </Button>
        )}
      </CardBody>
    </Card>
  );
}
