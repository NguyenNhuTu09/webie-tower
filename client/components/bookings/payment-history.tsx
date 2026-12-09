'use client';

import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { Card, CardBody, CardHeader, PriceTag, Skeleton, StatusBadge } from '@/components/ui';
import { bookingsApi } from '@/lib/api';
import { formatDateTime } from '@/lib/format';
import { queryKeys } from '@/lib/query-keys';
import { PAYMENT_STATUS, statusView } from '@/lib/status';

/** Các lần thanh toán của một booking, kèm link hóa đơn. Dùng cho khách và trang quản lý. */
export function PaymentHistory({ bookingId }: { bookingId: number }) {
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
                  <p className="text-xs text-amber-deep">Đã nhận tiền nhưng booking không được kích hoạt, sẽ được hoàn tiền.</p>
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
              </div>
            </li>
          ))}
        </ul>
      </CardBody>
    </Card>
  );
}
