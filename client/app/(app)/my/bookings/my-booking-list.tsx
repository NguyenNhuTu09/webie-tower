'use client';

import { keepPreviousData, useQueries, useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { HoldCountdown } from '@/components/bookings/hold-countdown';
import { PlaceCell } from '@/components/bookings/place-cell';
import {
  buttonClass,
  EmptyState,
  ErrorState,
  Pagination,
  PriceTag,
  Skeleton,
  StatusBadge,
  Table,
  Tabs,
  TBody,
  TD,
  TH,
  THead,
  TR,
} from '@/components/ui';
import { bookingsApi, type Booking } from '@/lib/api';
import { bookingRange, bookingStatusView, isOpenHold } from '@/lib/booking';
import { formatPeriod } from '@/lib/format';
import { queryKeys } from '@/lib/query-keys';

type FilterValue = 'all' | bookingsApi.MyBookingsFilter;

const FILTERS: Array<{ value: FilterValue; label: string; empty: string }> = [
  { value: 'all', label: 'Tất cả', empty: 'Bạn chưa có booking nào.' },
  { value: 'pending', label: 'Chờ thanh toán', empty: 'Không có chỗ nào đang giữ.' },
  { value: 'active', label: 'Đang thuê', empty: 'Bạn chưa thuê chỗ nào.' },
  { value: 'expiring', label: 'Sắp hết hạn', empty: 'Không có booking nào kết thúc trong 7 ngày tới.' },
  { value: 'history', label: 'Đã qua', empty: 'Chưa có booking nào đã kết thúc hoặc đã hủy.' },
];

const LIMIT = 10;

export function MyBookingList() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const filter = (FILTERS.find((f) => f.value === searchParams.get('filter'))?.value ?? 'all') as FilterValue;
  const page = Math.max(1, Number(searchParams.get('page')) || 1);

  const query = { filter: filter === 'all' ? undefined : filter, page, limit: LIMIT };
  const { data, isPending, isError, error, refetch } = useQuery({
    queryKey: queryKeys.bookings.mine(query),
    queryFn: ({ signal }) => bookingsApi.listMyBookings(query, signal),
    placeholderData: keepPreviousData,
  });

  function go(next: { filter?: FilterValue; page?: number }) {
    const params = new URLSearchParams();
    const f = next.filter ?? filter;
    const p = next.page ?? 1;
    if (f !== 'all') params.set('filter', f);
    if (p > 1) params.set('page', String(p));
    const search = params.toString();
    router.replace(search ? `${pathname}?${search}` : pathname, { scroll: false });
  }

  // Số booking mỗi tab: một truy vấn nhỏ (limit 1) cho mỗi bộ lọc, chỉ lấy total.
  const counts = useQueries({
    queries: FILTERS.map((f) => {
      const q = { filter: f.value === 'all' ? undefined : f.value, page: 1, limit: 1 };
      return { queryKey: queryKeys.bookings.mine(q), queryFn: ({ signal }: { signal: AbortSignal }) => bookingsApi.listMyBookings(q, signal), staleTime: 30_000 };
    }),
  });

  const emptyText = FILTERS.find((f) => f.value === filter)!.empty;

  return (
    <div className="space-y-4">
      <Tabs value={filter} onChange={(value) => go({ filter: value })} items={FILTERS.map(({ value, label }, i) => ({ value, label, count: counts[i].data?.total }))} />
      {isPending ? (
        <Skeleton className="h-64 w-full rounded-card" />
      ) : isError ? (
        <ErrorState message={error.message} onRetry={() => refetch()} />
      ) : data.items.length === 0 ? (
        <EmptyState
          title={emptyText}
          description="Chọn một tòa nhà để xem chỗ trống và đặt ghế."
          action={
            <Link href="/buildings" className={buttonClass({ size: 'sm' })}>
              Tìm chỗ
            </Link>
          }
        />
      ) : (
        <>
          <div className="hidden md:block">
            <Table>
              <THead>
                <tr>
                  <TH>Chỗ</TH>
                  <TH>Thời gian</TH>
                  <TH>Trạng thái</TH>
                  <TH className="text-right">Tổng tiền</TH>
                </tr>
              </THead>
              <TBody>
                {data.items.map((booking) => {
                  const range = bookingRange(booking);
                  return (
                    <TR key={booking.id} className="cursor-pointer" onClick={() => router.push(`/my/bookings/${booking.id}`)}>
                      <TD className="max-w-sm">
                        <PlaceCell booking={booking} />
                      </TD>
                      <TD className="whitespace-nowrap">
                        {range.text}
                        <span className="block text-xs text-muted">{formatPeriod(booking.periodUnit, booking.periodCount)}</span>
                      </TD>
                      <TD>
                        <StatusCell booking={booking} onExpire={() => refetch()} />
                      </TD>
                      <TD className="text-right">
                        <PriceTag amount={booking.totalAmount} />
                      </TD>
                    </TR>
                  );
                })}
              </TBody>
            </Table>
          </div>
          <ul className="space-y-3 md:hidden">
            {data.items.map((booking) => {
              const range = bookingRange(booking);
              return (
                <li key={booking.id}>
                  <Link href={`/my/bookings/${booking.id}`} className="block rounded-card bg-white p-4 shadow-card ring-1 ring-ink/[0.04]">
                    <div className="flex items-start justify-between gap-3">
                      <PlaceCell booking={booking} />
                      <StatusCell booking={booking} onExpire={() => refetch()} />
                    </div>
                    <div className="mt-3 flex items-end justify-between gap-2 border-t border-line pt-3 text-sm">
                      <span>{range.text}</span>
                      <PriceTag amount={booking.totalAmount} className="font-semibold" />
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
          {data.total > data.limit && <Pagination page={data.page} limit={data.limit} total={data.total} onPageChange={(p) => go({ page: p })} />}
        </>
      )}
    </div>
  );
}

function StatusCell({ booking, onExpire }: { booking: Booking; onExpire: () => void }) {
  return (
    <span className="inline-flex flex-col items-start gap-1">
      <StatusBadge status={bookingStatusView(booking)} />
      {isOpenHold(booking) && booking.holdExpiresAt && (
        <span className="text-xs text-muted">
          Còn <HoldCountdown holdExpiresAt={booking.holdExpiresAt} onExpire={onExpire} />
        </span>
      )}
    </span>
  );
}
