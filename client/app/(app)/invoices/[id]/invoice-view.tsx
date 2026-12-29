'use client';

import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useAuth } from '@/components/auth/auth-provider';
import { Logo } from '@/components/logo';
import { Button, EmptyState, ErrorState, PriceTag, Skeleton } from '@/components/ui';
import { ApiError, bookingsApi, catalogApi, errorMessage } from '@/lib/api';
import { bookingRange } from '@/lib/booking';
import { formatDateTime, formatPeriod, formatVnd, perPeriod } from '@/lib/format';
import { queryKeys } from '@/lib/query-keys';

/** Hóa đơn in được: GET /invoices/:id, kèm chi tiết booking và địa chỉ tòa nhà. */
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
          <Link href={`/my/bookings/${b.id}`} className="text-sm text-muted hover:text-navy">
            ← Booking #{b.id}
          </Link>
        )}
        <Button variant="secondary" onClick={() => window.print()}>
          In hóa đơn
        </Button>
      </div>

      <article className="rounded-card bg-white shadow-card ring-1 ring-ink/[0.04] p-6 sm:p-10 print:p-0 print:shadow-none print:ring-0">
        <header className="flex flex-wrap items-start justify-between gap-6 border-b border-line pb-6">
          <div className="space-y-1">
            <Logo />
            <p className="text-sm text-muted">{b.building.name}</p>
            {building.data?.address && <p className="text-sm text-muted">{building.data.address}</p>}
          </div>
          <div className="text-right">
            <h1 className="font-display text-2xl font-semibold text-navy">Hóa đơn</h1>
            <p className="font-mono text-sm text-ink">{inv.invoiceNo}</p>
            <p className="text-sm text-muted">Ngày lập {formatDateTime(inv.issuedAt)}</p>
          </div>
        </header>

        <section className="grid gap-6 border-b border-line py-6 text-sm sm:grid-cols-2">
          <div>
            <p className="mb-1 text-xs font-medium uppercase tracking-wide text-muted">Khách thuê</p>
            <p className="font-medium text-ink">{b.user.fullName}</p>
            <p className="text-muted">{b.user.email}</p>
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
              <th className="py-3 text-right font-medium">Đơn giá</th>
              <th className="py-3 text-right font-medium">Số kỳ</th>
              <th className="py-3 text-right font-medium">Thành tiền</th>
            </tr>
          </thead>
          <tbody>
            <tr className="border-b border-line align-top">
              <td className="py-4 pr-4">
                <p className="font-medium text-ink">Thuê {b.seat ? 'ghế' : 'nguyên phòng'}</p>
                <p className="text-muted">{place}</p>
              </td>
              <td className="whitespace-nowrap py-4 text-right">
                {formatVnd(b.unitPrice)}
                <span className="text-muted">{perPeriod(b.periodUnit)}</span>
              </td>
              <td className="whitespace-nowrap py-4 text-right">{formatPeriod(b.periodUnit, b.periodCount)}</td>
              <td className="whitespace-nowrap py-4 text-right">{formatVnd(inv.rentAmount)}</td>
            </tr>
            {inv.depositAmount > 0 && (
              <tr className="border-b border-line align-top">
                <td className="py-4 pr-4">
                  <p className="font-medium text-ink">Tiền cọc</p>
                  <p className="text-muted">Hoàn lại khi kết thúc hợp đồng, không phải doanh thu</p>
                </td>
                <td className="py-4" />
                <td className="py-4" />
                <td className="whitespace-nowrap py-4 text-right">{formatVnd(inv.depositAmount)}</td>
              </tr>
            )}
          </tbody>
        </table>

        <div className="flex items-end justify-between pt-6">
          <p className="text-sm text-muted">Đã thanh toán</p>
          <PriceTag amount={inv.amount} className="font-display text-3xl text-ink" />
        </div>
        <p className="mt-10 text-xs text-muted">Hóa đơn được tạo tự động khi thanh toán thành công.</p>
      </article>
    </div>
  );
}
