'use client';

import { useMutation, useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useState } from 'react';
import { BookingSummary } from '@/components/bookings/booking-summary';
import { CancelBookingDialog } from '@/components/bookings/cancel-booking-dialog';
import { HoldCountdown } from '@/components/bookings/hold-countdown';
import { PaymentHistory } from '@/components/bookings/payment-history';
import { RenewBookingDialog } from '@/components/bookings/renew-booking-dialog';
import { Button, buttonClass, Card, CardBody, EmptyState, ErrorState, PageHeader, Skeleton, useToast } from '@/components/ui';
import { ApiError, bookingsApi, errorMessage } from '@/lib/api';
import { canRenew, canSelfCancel, isOpenHold } from '@/lib/booking';
import { formatDateTime, formatVnd } from '@/lib/format';
import { queryKeys } from '@/lib/query-keys';

export function MyBookingDetail() {
  const params = useParams<{ id: string }>();
  const id = Number(params.id);
  const valid = Number.isInteger(id) && id > 0;
  const [cancelOpen, setCancelOpen] = useState(false);
  const [renewOpen, setRenewOpen] = useState(false);
  const toast = useToast();
  const { data: booking, isPending, isError, error, refetch } = useQuery({
    queryKey: queryKeys.bookings.detail(id),
    queryFn: ({ signal }) => bookingsApi.getBooking(id, signal),
    enabled: valid,
  });
  const payment = useMutation({
    mutationFn: () => bookingsApi.startPayment(id),
    onSuccess: (result) => {
      if (result.checkoutUrl) window.location.assign(bookingsApi.checkoutHref(result.checkoutUrl));
      else toast.error('Cổng thanh toán chưa trả link, vui lòng thử lại.');
    },
    onError: (err) => toast.error(errorMessage(err)),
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

  const place = booking.seat ? `Ghế ${booking.seat.code}` : 'Nguyên phòng';

  return (
    <>
      <PageHeader
        title={`${place} · ${booking.room.name}`}
        description={
          <Link href="/my/bookings" className="hover:text-navy">
            ← Booking của tôi · #{booking.id}
          </Link>
        }
      />
      <div className="grid max-w-5xl grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        {/* Trên điện thoại khối hành động (đồng hồ giữ chỗ, thanh toán) lên trước bảng chi tiết */}
        <div className="space-y-4 lg:order-2">
          {open && booking.holdExpiresAt && (
            <Card className="bg-amber-50 ring-amber/50">
              <CardBody className="space-y-3">
                <p className="text-sm font-semibold text-amber-deep">Đang giữ chỗ cho bạn</p>
                <HoldCountdown holdExpiresAt={booking.holdExpiresAt} onExpire={() => refetch()} className="block text-4xl font-semibold text-ink" />
                <p className="text-sm text-muted">Thanh toán trước {formatDateTime(booking.holdExpiresAt)}, quá hạn chỗ sẽ được nhả cho người khác.</p>
                <Button size="lg" className="w-full" loading={payment.isPending} onClick={() => payment.mutate()}>
                  Thanh toán {formatVnd(booking.payableAmount)}
                </Button>
                {booking.invoiceId && (
                  <Link href={`/invoices/${booking.invoiceId}`} className={buttonClass({ variant: 'secondary', className: 'w-full' })}>
                    Xem và sửa hóa đơn
                  </Link>
                )}
                {canSelfCancel(booking) && (
                  <button type="button" onClick={() => setCancelOpen(true)} className="w-full text-center text-sm font-medium text-muted underline-offset-2 hover:text-danger hover:underline">
                    Hủy giữ chỗ
                  </button>
                )}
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
            <Card className="bg-teal-50 ring-teal/30">
              <CardBody className="space-y-3">
                <p className="text-sm font-semibold text-teal">Đã thanh toán, booking đang có hiệu lực.</p>
                <p className="text-sm text-muted">Muốn dùng tiếp? Gia hạn để giữ đúng chỗ này cho kỳ sau.</p>
                {canRenew(booking) && (
                  <Button variant="secondary" className="w-full" onClick={() => setRenewOpen(true)}>
                    Gia hạn
                  </Button>
                )}
              </CardBody>
            </Card>
          )}
        </div>
        <div className="space-y-6 lg:order-1">
          <BookingSummary booking={booking} bookingHref={(target) => `/my/bookings/${target}`} />
          <PaymentHistory bookingId={booking.id} />
        </div>
      </div>
      {booking.status === 'ACTIVE' && (
        <RenewBookingDialog key={booking.id} booking={booking} open={renewOpen} onClose={() => setRenewOpen(false)} />
      )}
      <CancelBookingDialog
        booking={booking}
        open={cancelOpen}
        onClose={() => setCancelOpen(false)}
        description="Bạn chưa thanh toán nên hủy không mất phí. Chỗ sẽ được trả lại để người khác đặt."
      />
    </>
  );
}
