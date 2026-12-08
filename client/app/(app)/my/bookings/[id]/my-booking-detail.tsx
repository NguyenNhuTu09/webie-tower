'use client';

import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useState } from 'react';
import { BookingSummary } from '@/components/bookings/booking-summary';
import { CancelBookingDialog } from '@/components/bookings/cancel-booking-dialog';
import { HoldCountdown } from '@/components/bookings/hold-countdown';
import { Button, buttonClass, Card, CardBody, EmptyState, ErrorState, PageHeader, Skeleton } from '@/components/ui';
import { ApiError, bookingsApi } from '@/lib/api';
import { canSelfCancel, isOpenHold } from '@/lib/booking';
import { formatDateTime } from '@/lib/format';
import { queryKeys } from '@/lib/query-keys';

export function MyBookingDetail() {
  const params = useParams<{ id: string }>();
  const id = Number(params.id);
  const valid = Number.isInteger(id) && id > 0;
  const [cancelOpen, setCancelOpen] = useState(false);
  const { data: booking, isPending, isError, error, refetch } = useQuery({
    queryKey: queryKeys.bookings.detail(id),
    queryFn: ({ signal }) => bookingsApi.getBooking(id, signal),
    enabled: valid,
  });

  if (!valid || (error instanceof ApiError && error.status === 404)) {
    return (
      <EmptyState
        title="Không tìm thấy booking"
        description="Booking không tồn tại hoặc không thuộc tài khoản của bạn."
        action={
          <Link href="/my/bookings" className={buttonClass({ size: 'sm' })}>
            Về danh sách
          </Link>
        }
      />
    );
  }
  if (isPending) return <Skeleton className="h-96 w-full rounded-card" />;
  if (isError) return <ErrorState message={error.message} onRetry={() => refetch()} />;

  const open = isOpenHold(booking);

  return (
    <>
      <PageHeader
        title={`Booking #${booking.id}`}
        description={
          <Link href="/my/bookings" className="hover:text-navy">
            ← Booking của tôi
          </Link>
        }
        actions={
          canSelfCancel(booking) ? (
            <Button variant="outline" onClick={() => setCancelOpen(true)}>
              Hủy giữ chỗ
            </Button>
          ) : undefined
        }
      />
      <div className="grid max-w-5xl gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <BookingSummary booking={booking} />
        <div className="space-y-4">
          {open && booking.holdExpiresAt && (
            <Card className="border-amber bg-amber-50">
              <CardBody className="space-y-2">
                <p className="text-sm font-semibold text-amber-deep">Đang giữ chỗ cho bạn</p>
                <HoldCountdown holdExpiresAt={booking.holdExpiresAt} onExpire={() => refetch()} className="block text-4xl font-semibold text-ink" />
                <p className="text-sm text-muted">Thanh toán trước {formatDateTime(booking.holdExpiresAt)}, quá hạn chỗ sẽ được nhả cho người khác.</p>
              </CardBody>
            </Card>
          )}
          {!open && (booking.status === 'HOLD' || booking.status === 'PENDING_PAYMENT') && (
            <Card>
              <CardBody className="space-y-3 text-sm text-muted">
                <p>Đã hết thời gian giữ chỗ nên chỗ đã được nhả. Bạn có thể đặt lại nếu chỗ còn trống.</p>
                <Link href={`/rooms/${booking.room.id}`} className={buttonClass({ size: 'sm' })}>
                  Đặt lại
                </Link>
              </CardBody>
            </Card>
          )}
          {booking.status === 'ACTIVE' && (
            <Card>
              <CardBody className="text-sm text-muted">Booking đã thanh toán và đang có hiệu lực.</CardBody>
            </Card>
          )}
        </div>
      </div>
      <CancelBookingDialog
        booking={booking}
        open={cancelOpen}
        onClose={() => setCancelOpen(false)}
        description="Bạn chưa thanh toán nên hủy không mất phí. Chỗ sẽ được trả lại để người khác đặt."
      />
    </>
  );
}
