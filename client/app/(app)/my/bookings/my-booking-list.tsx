'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { HoldCountdown } from '@/components/bookings/hold-countdown';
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
import { bookingPlace, bookingRange, bookingStatusView, isOpenHold } from '@/lib/booking';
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

  const emptyText = FILTERS.find((f) => f.value === filter)!.empty;

  return (
    <div className="space-y-4">
      <Tabs value={filter} onChange={(value) => go({ filter: value })} items={FILTERS.map(({ value, label }) => ({ value, label }))} />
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
                  <TH>Mã</TH>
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
                      <TD>
                        <Link href={`/my/bookings/${booking.id}`} className="font-semibold text-navy hover:underline" onClick={(e) => e.stopPropagation()}>
                          #{booking.id}
                        </Link>
                      </TD>
                      <TD className="max-w-xs text-muted">{bookingPlace(booking)}</TD>
                      <TD className="whitespace-nowrap">
                        {range.first} – {range.last}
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
                  <Link href={`/my/bookings/${booking.id}`} className="block space-y-2 rounded-card border border-line bg-white p-4 shadow-card">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-navy">#{booking.id}</span>
                      <StatusCell booking={booking} onExpire={() => refetch()} />
                    </div>
                    <p className="text-sm text-muted">{bookingPlace(booking)}</p>
                    <div className="flex items-end justify-between gap-2 text-sm">
                      <span>
                        {range.first} – {range.last}
                      </span>
                      <PriceTag amount={booking.totalAmount} />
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
