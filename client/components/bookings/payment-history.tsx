'use client';

import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { Button, Card, CardBody, CardHeader, PriceTag, Skeleton, StatusBadge } from '@/components/ui';
import { bookingsApi } from '@/lib/api';
import { formatDateTime } from '@/lib/format';
import { queryKeys } from '@/lib/query-keys';
import type { Payment } from '@/lib/api';
import { PAYMENT_STATUS, statusView } from '@/lib/status';

/**
 * Các lần thanh toán của một booking, kèm link hóa đơn. Dùng cho khách và trang quản lý.
 * Trang quản lý truyền `onMarkRefunded` để hiện nút ghi nhận hoàn tiền cho lần cần hoàn.
 */
export function PaymentHistory({
  bookingId,
  onMarkRefunded,
}: {
  bookingId: number;
  onMarkRefunded?: (payment: Payment) => void;
}) {
  const { data, isPending, isError } = useQuery({
    queryKey: queryKeys.bookings.payments(bookingId),
    queryFn: ({ signal }) => bookingsApi.listPayments(bookingId, signal),
  });

  if (isPending) return <Skeleton className="h-32 w-full rounded-card" />;
  if (isError || data.length === 0) return null;

  return (
    <Card>
      <CardHeader title="Lịch sử thanh toán" />
      <CardBody className="p-0">
        <ul className="divide-y divide-line text-sm">
          {data.map((payment) => (
            <li key={payment.id} className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1 px-5 py-3">
              <div className="min-w-0 space-y-0.5">
                <p className="font-mono text-xs text-muted">{payment.orderCode}</p>
                <p className="text-ink">
                  {formatDateTime(payment.paidAt ?? payment.createdAt)}
                  {payment.provider === 'MOCK' && <span className="text-muted"> · cổng giả lập</span>}
                </p>
                {payment.refundRequired && (
                  <p className="text-xs text-amber-deep">
                    {onMarkRefunded
                      ? 'Booking đã hủy hoặc khách trả thừa: cần hoàn số tiền này cho khách.'
                      : 'Đã nhận tiền nhưng booking không được kích hoạt, sẽ được hoàn tiền.'}
                  </p>
                )}
                {payment.invoiceId && (
                  <Link href={`/invoices/${payment.invoiceId}`} className="inline-block text-sm font-medium text-teal hover:underline">
                    Xem hóa đơn
                  </Link>
                )}
              </div>
              <div className="flex flex-col items-end gap-1">
                <PriceTag amount={payment.amount} className="font-medium" />
                <StatusBadge status={statusView(PAYMENT_STATUS, payment.status)} />
                {onMarkRefunded && payment.refundRequired && (
                  <Button size="sm" variant="secondary" className="mt-1" onClick={() => onMarkRefunded(payment)}>
                    Đánh dấu đã hoàn tiền
                  </Button>
                )}
              </div>
            </li>
          ))}
        </ul>
      </CardBody>
    </Card>
  );
}
