'use client';

import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useAuth } from '@/components/auth/auth-provider';
import { InvoiceActions } from '@/components/invoices/invoice-actions';
import { Logo } from '@/components/logo';
import { Button, EmptyState, ErrorState, PriceTag, Skeleton, StatusBadge } from '@/components/ui';
import { ApiError, bookingsApi, catalogApi, errorMessage, type InvoiceStatus } from '@/lib/api';
import { bookingRange } from '@/lib/booking';
import { formatDateTime, formatPeriod, formatVnd, perPeriod } from '@/lib/format';
import { queryKeys } from '@/lib/query-keys';
import { MY_INVOICE_STATUS, statusView } from '@/lib/status';

const FOOTNOTE: Partial<Record<InvoiceStatus, string>> = {
  DRAFT: 'Bản nháp, chưa có giá trị thanh toán.',
  UNPAID: 'Hóa đơn chưa được thanh toán.',
  VOID: 'Hóa đơn đã hủy vì booking bị hủy hoặc hết thời gian giữ chỗ khi chưa thanh toán.',
  PAID: 'Hóa đơn đã thanh toán, thông tin không sửa được nữa.',
};

/** Hóa đơn in được, kèm chi tiết booking và địa chỉ tòa nhà. Chủ booking có thêm khối sửa / chốt / thanh toán theo trạng thái. */
export function InvoiceView() {
  const params = useParams<{ id: string }>();
  const id = Number(params.id);
  const valid = Number.isInteger(id) && id > 0;
  const { user } = useAuth();

  const invoice = useQuery({
    queryKey: queryKeys.invoices.detail(id),
    queryFn: ({ signal }) => bookingsApi.getInvoice(id, signal),
    enabled: valid,
  });
  const bookingId = invoice.data?.bookingId ?? 0;
  const booking = useQuery({
    queryKey: queryKeys.bookings.detail(bookingId),
    queryFn: ({ signal }) => bookingsApi.getBooking(bookingId, signal),
    enabled: bookingId > 0,
  });
  const buildingId = booking.data?.building.id ?? 0;
  const building = useQuery({
    queryKey: queryKeys.buildings.detail(buildingId),
    queryFn: ({ signal }) => catalogApi.getBuilding(buildingId, signal),
    enabled: buildingId > 0,
  });

  if (!valid || (invoice.error instanceof ApiError && invoice.error.status === 404)) {
    return <EmptyState title="Không tìm thấy hóa đơn" description="Hóa đơn không tồn tại hoặc bạn không có quyền xem." />;
  }
  const error = invoice.error ?? booking.error;
  if (error) return <ErrorState message={errorMessage(error)} onRetry={() => (invoice.isError ? invoice.refetch() : booking.refetch())} />;
  if (!invoice.data || !booking.data) return <Skeleton className="h-[32rem] w-full max-w-3xl rounded-card" />;

  const inv = invoice.data;
  const b = booking.data;
  const range = bookingRange(b);
  const isStaff = user?.role === 'ADMIN' || user?.role === 'MANAGER';
  const place = `${b.floor.name} · ${b.room.name} · ${b.seat ? `Ghế ${b.seat.code}` : 'Nguyên phòng'}`;

  return (
    <div className="max-w-3xl">
      <div className="mb-4 flex items-center justify-between gap-3 print:hidden">
        {isStaff ? (
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
            <Link href="/admin/invoices" className="hover:text-navy">
              ← Danh sách hóa đơn
            </Link>
            <Link href={`/admin/bookings/${b.id}`} className="hover:text-navy">
              Booking #{b.id}
            </Link>
          </div>
        ) : (
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
            <Link href="/my/invoices" className="hover:text-navy">
              ← Hóa đơn của tôi
            </Link>
            <Link href={`/my/bookings/${b.id}`} className="hover:text-navy">
              Booking #{b.id}
            </Link>
          </div>
        )}
        <Button variant="secondary" onClick={() => window.print()}>
          In hóa đơn
        </Button>
      </div>

      {user?.id === b.userId && <InvoiceActions invoice={inv} />}

      <article className="rounded-card bg-white shadow-card ring-1 ring-ink/[0.04] p-6 sm:p-10 print:p-0 print:shadow-none print:ring-0">
        <header className="flex flex-wrap items-start justify-between gap-6 border-b border-line pb-6">
          <div className="space-y-1">
            <Logo />
            <p className="text-sm text-muted">{b.building.name}</p>
            {building.data?.address && <p className="text-sm text-muted">{building.data.address}</p>}
          </div>
          <div className="sm:text-right">
            <h1 className="font-display text-2xl font-semibold text-navy">Hóa đơn</h1>
            <p className="font-mono text-sm text-ink">{inv.invoiceNo}</p>
            <p className="text-sm text-muted">{inv.issuedAt ? `Ngày lập ${formatDateTime(inv.issuedAt)}` : `Tạo lúc ${formatDateTime(inv.createdAt)}`}</p>
            <StatusBadge status={statusView(MY_INVOICE_STATUS, inv.status)} className="mt-2" />
          </div>
        </header>

        <section className="grid gap-6 border-b border-line py-6 text-sm sm:grid-cols-2">
          <div className="min-w-0 break-words">
            <p className="mb-1 text-xs font-medium uppercase tracking-wide text-muted">Người mua</p>
            <p className="font-medium text-ink">{inv.billing.company ?? inv.billing.name}</p>
            {inv.billing.company && <p className="text-muted">{inv.billing.name}</p>}
            {inv.billing.taxCode && <p className="text-muted">MST {inv.billing.taxCode}</p>}
            {inv.billing.address && <p className="text-muted">{inv.billing.address}</p>}
            <p className="text-muted">{inv.billing.email}</p>
            {inv.billing.phone && <p className="text-muted">{inv.billing.phone}</p>}
          </div>
          <div className="sm:text-right">
            <p className="mb-1 text-xs font-medium uppercase tracking-wide text-muted">Booking</p>
            <p className="font-medium text-ink">#{b.id}</p>
            <p className="text-muted">
              {range.text}
            </p>
          </div>
        </section>

        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-line text-left text-xs uppercase tracking-wide text-muted">
              <th className="py-3 font-medium">Nội dung</th>
              <th className="hidden py-3 text-right font-medium sm:table-cell">Đơn giá</th>
              <th className="hidden py-3 text-right font-medium sm:table-cell">Số kỳ</th>
              <th className="py-3 text-right font-medium">Thành tiền</th>
            </tr>
          </thead>
          <tbody>
            <tr className="border-b border-line align-top">
              <td className="py-4 pr-4">
                <p className="font-medium text-ink">Thuê {b.seat ? 'ghế' : 'nguyên phòng'}</p>
                <p className="text-muted">{place}</p>
                <p className="text-muted sm:hidden">
                  {formatVnd(b.unitPrice)}
                  {perPeriod(b.periodUnit)} × {formatPeriod(b.periodUnit, b.periodCount)}
                </p>
              </td>
              <td className="hidden whitespace-nowrap py-4 text-right sm:table-cell">
                {formatVnd(b.unitPrice)}
                <span className="text-muted">{perPeriod(b.periodUnit)}</span>
              </td>
              <td className="hidden whitespace-nowrap py-4 text-right sm:table-cell">{formatPeriod(b.periodUnit, b.periodCount)}</td>
              <td className="whitespace-nowrap py-4 text-right">{formatVnd(inv.rentAmount)}</td>
            </tr>
            {inv.depositAmount > 0 && (
              <tr className="border-b border-line align-top">
                <td className="py-4 pr-4">
                  <p className="font-medium text-ink">Tiền cọc</p>
                  <p className="text-muted">Hoàn lại khi kết thúc hợp đồng, không phải doanh thu</p>
                </td>
                <td className="hidden py-4 sm:table-cell" />
                <td className="hidden py-4 sm:table-cell" />
                <td className="whitespace-nowrap py-4 text-right">{formatVnd(inv.depositAmount)}</td>
              </tr>
            )}
          </tbody>
        </table>

        <div className="flex items-end justify-between pt-6">
          <p className="text-sm text-muted">{inv.paidAt ? `Đã thanh toán ${formatDateTime(inv.paidAt)}` : 'Tổng phải trả'}</p>
          <PriceTag amount={inv.amount} className="font-display text-3xl text-ink" />
        </div>
        {inv.billing.note && <p className="mt-6 whitespace-pre-line break-words border-t border-line pt-4 text-sm text-ink">Ghi chú: {inv.billing.note}</p>}
        <p className="mt-10 text-xs text-muted">{FOOTNOTE[inv.status] ?? 'Hóa đơn được tạo tự động từ booking.'}</p>
      </article>
    </div>
  );
}
