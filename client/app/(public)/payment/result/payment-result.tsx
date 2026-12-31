'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useAuth } from '@/components/auth/auth-provider';
import { buttonClass, Card, CardBody, PriceTag, Spinner } from '@/components/ui';
import { bookingsApi } from '@/lib/api';
import { bookingPlace, isOpenHold } from '@/lib/booking';
import { queryKeys } from '@/lib/query-keys';

/** Hỏi lại trạng thái booking tối đa chừng này sau khi cổng báo thành công. */
const CONFIRM_TIMEOUT_MS = 30_000;
const POLL_MS = 2_000;

/**
 * Trang cổng thanh toán trả người dùng về (?orderCode=&result=SUCCESS|FAILED&bookingId=).
 * Kết quả trên URL chỉ để hiển thị nhanh: trạng thái thật lấy từ backend, hỏi lại tới khi booking ACTIVE.
 */
export function PaymentResult() {
  const params = useSearchParams();
  const reportedSuccess = params.get('result') === 'SUCCESS';
  const orderCode = params.get('orderCode');
  const bookingId = Number(params.get('bookingId'));
  const hasBooking = Number.isInteger(bookingId) && bookingId > 0;
  const { status: authStatus } = useAuth();
  const queryClient = useQueryClient();
  const [timedOut, setTimedOut] = useState(false);

  // Dữ liệu booking cũ trong cache không còn đúng sau khi thanh toán
  useEffect(() => {
    void queryClient.invalidateQueries({ queryKey: queryKeys.bookings.all });
    void queryClient.invalidateQueries({ queryKey: queryKeys.invoices.all });
    void queryClient.invalidateQueries({ queryKey: ['rooms'] });
  }, [queryClient]);

  useEffect(() => {
    if (!reportedSuccess) return;
    const timer = setTimeout(() => setTimedOut(true), CONFIRM_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [reportedSuccess]);

  const enabled = hasBooking && authStatus === 'authenticated';
  const booking = useQuery({
    queryKey: queryKeys.bookings.detail(bookingId),
    queryFn: ({ signal }) => bookingsApi.getBooking(bookingId, signal),
    enabled,
    refetchInterval: (query) =>
      reportedSuccess && !timedOut && query.state.data?.status !== 'ACTIVE' ? POLL_MS : false,
  });
  const active = booking.data?.status === 'ACTIVE';
  const payments = useQuery({
    queryKey: queryKeys.bookings.payments(bookingId),
    queryFn: ({ signal }) => bookingsApi.listPayments(bookingId, signal),
    enabled: enabled && active,
  });
  const invoiceId = payments.data?.find((p) => p.orderCode === orderCode)?.invoiceId ?? payments.data?.find((p) => p.invoiceId)?.invoiceId;

  const detailHref = hasBooking ? `/my/bookings/${bookingId}` : '/my/bookings';
  const confirming = reportedSuccess && enabled && !active && !timedOut && !booking.isError;

  let tone: 'success' | 'pending' | 'fail';
  let title: string;
  let body: string;
  if (active) {
    tone = 'success';
    title = 'Thanh toán thành công';
    body = 'Booking đã được kích hoạt. Hóa đơn đã sẵn sàng để xem và in.';
  } else if (confirming) {
    tone = 'pending';
    title = 'Đang xác nhận thanh toán';
    body = 'Cổng thanh toán đã báo thành công, hệ thống đang ghi nhận. Vui lòng chờ vài giây.';
  } else if (reportedSuccess) {
    tone = 'pending';
    title = 'Chưa nhận được xác nhận';
    body = enabled
      ? 'Hệ thống chưa ghi nhận thanh toán. Bạn có thể xem lại trạng thái trong trang booking sau ít phút.'
      : 'Đăng nhập để xem trạng thái booking của bạn.';
  } else {
    tone = 'fail';
    title = 'Thanh toán chưa thành công';
    body =
      booking.data && isOpenHold(booking.data)
        ? 'Giao dịch chưa hoàn tất. Chỗ vẫn đang được giữ, bạn có thể thanh toán lại.'
        : 'Giao dịch chưa hoàn tất. Nếu chỗ vẫn còn trong thời gian giữ, bạn có thể thanh toán lại từ trang booking.';
  }

  const titleClass = { success: 'text-teal', pending: 'text-navy', fail: 'text-danger' }[tone];
  const borderClass = { success: 'border-teal/40', pending: 'border-line', fail: 'border-danger/30' }[tone];

  return (
    <div className="mx-auto w-full max-w-md px-4 py-16">
      <Card className={borderClass}>
        <CardBody className="space-y-4">
          <div className="flex items-center gap-3">
            {confirming && <Spinner className="size-5 text-navy" />}
            <h1 className={`text-2xl font-semibold ${titleClass}`} aria-live="polite">
              {title}
            </h1>
          </div>
          <p className="text-sm text-muted">{body}</p>

          {booking.data && (
            <div className="rounded-card border border-line bg-subtle px-4 py-3 text-sm">
              <p className="font-medium text-ink">Booking #{booking.data.id}</p>
              <p className="text-muted">{bookingPlace(booking.data)}</p>
              <PriceTag amount={booking.data.payableAmount} className="mt-1 block font-medium text-ink" />
            </div>
          )}
          {orderCode && (
            <p className="text-xs text-muted">
              Mã giao dịch: <span className="font-mono">{orderCode}</span>
            </p>
          )}

          <div className="space-y-2">
            {active && invoiceId && (
              <Link href={`/invoices/${invoiceId}`} className={buttonClass({ className: 'w-full' })}>
                Xem hóa đơn
              </Link>
            )}
            {authStatus === 'anonymous' ? (
              <Link href={`/login?next=${encodeURIComponent(detailHref)}`} className={buttonClass({ className: 'w-full' })}>
                Đăng nhập để xem booking
              </Link>
            ) : (
              <Link
                href={detailHref}
                className={buttonClass({ variant: active && invoiceId ? 'secondary' : 'primary', className: 'w-full' })}
              >
                {tone === 'fail' && booking.data && isOpenHold(booking.data) ? 'Thanh toán lại' : 'Xem booking'}
              </Link>
            )}
          </div>
        </CardBody>
      </Card>
    </div>
  );
}
