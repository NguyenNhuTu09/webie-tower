'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/components/auth/auth-provider';
import { RevenueChart } from '@/components/dashboard/revenue-chart';
import {
  Card,
  CardBody,
  CardHeader,
  ErrorState,
  PageHeader,
  PriceTag,
  Select,
  Skeleton,
  StatCard,
  StatusBadge,
  Tabs,
} from '@/components/ui';
import { catalogApi, dashboardApi, errorMessage, type DashboardSummary, type ExpiringReport } from '@/lib/api';
import { daysLeft, formatPercent, presetRange, RANGE_PRESETS, revenueGrouping, type RangePreset } from '@/lib/dashboard';
import { formatDate, formatVnd } from '@/lib/format';
import { queryKeys } from '@/lib/query-keys';
import { BOOKING_STATUS, statusView } from '@/lib/status';

const BUILDINGS_QUERY = { managedOnly: 'true', limit: 100 };
const EXPIRING_DAYS = [7, 14, 30] as const;
const STATUS_ORDER = ['ACTIVE', 'PENDING_PAYMENT', 'HOLD', 'EXPIRED', 'CANCELLED'] as const;

/** /admin: số liệu tổng, doanh thu, booking sắp hết hạn. Manager chỉ thấy tòa mình quản lý (backend lọc). */
export function DashboardView() {
  const { user } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const preset = (RANGE_PRESETS.find((p) => p.value === searchParams.get('range'))?.value ?? 'month') as RangePreset;
  const rawBuilding = Number(searchParams.get('buildingId'));
  const buildingId = rawBuilding > 0 ? rawBuilding : undefined;
  const rawDays = Number(searchParams.get('days'));
  const days = EXPIRING_DAYS.find((d) => d === rawDays) ?? 7;

  function go(next: { range?: RangePreset; buildingId?: string; days?: number }) {
    const params = new URLSearchParams(searchParams.toString());
    if (next.range === 'month') params.delete('range');
    else if (next.range) params.set('range', next.range);
    if (next.buildingId) params.set('buildingId', next.buildingId);
    else if (next.buildingId === '') params.delete('buildingId');
    if (next.days === 7) params.delete('days');
    else if (next.days) params.set('days', String(next.days));
    const s = params.toString();
    router.replace(s ? `${pathname}?${s}` : pathname, { scroll: false });
  }

  const range = presetRange(preset);
  const summaryQuery = { ...range, buildingId };
  const revenueQuery = { ...range, buildingId, groupBy: revenueGrouping(preset) };
  const expiringQuery = { buildingId, days };

  const buildings = useQuery({
    queryKey: queryKeys.buildings.list(BUILDINGS_QUERY),
    queryFn: ({ signal }) => catalogApi.listBuildings(BUILDINGS_QUERY, signal),
  });
  const summary = useQuery({
    queryKey: queryKeys.dashboard.summary(summaryQuery),
    queryFn: ({ signal }) => dashboardApi.getSummary(summaryQuery, signal),
    placeholderData: keepPreviousData,
  });
  const revenue = useQuery({
    queryKey: queryKeys.dashboard.revenue(revenueQuery),
    queryFn: ({ signal }) => dashboardApi.getRevenue(revenueQuery, signal),
    placeholderData: keepPreviousData,
  });
  const expiring = useQuery({
    queryKey: queryKeys.dashboard.expiring(expiringQuery),
    queryFn: ({ signal }) => dashboardApi.getExpiring(expiringQuery, signal),
    placeholderData: keepPreviousData,
  });

  const isAdmin = user?.role === 'ADMIN';
  const noBuildings = !isAdmin && buildings.data?.total === 0;
  const rangeLabel = `${formatDate(`${range.from}T00:00:00+07:00`)} – ${formatDate(`${range.to}T00:00:00+07:00`)}`;

  return (
    <>
      <PageHeader
        title="Tổng quan"
        description={isAdmin ? 'Toàn hệ thống hoặc từng tòa.' : 'Các tòa bạn đang quản lý.'}
        actions={
          <div className="w-full sm:w-60">
            <Select aria-label="Tòa nhà" value={buildingId ? String(buildingId) : ''} onChange={(e) => go({ buildingId: e.target.value })}>
              <option value="">{isAdmin ? 'Tất cả tòa' : 'Mọi tòa tôi quản lý'}</option>
              {buildings.data?.items.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </Select>
          </div>
        }
      />
      {noBuildings ? (
        <Card>
          <CardBody className="text-sm text-muted">Bạn chưa được giao tòa nhà nào nên chưa có số liệu. Liên hệ Admin để được gán làm Manager.</CardBody>
        </Card>
      ) : (
        <div className="space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <Tabs value={preset} onChange={(value) => go({ range: value })} items={RANGE_PRESETS} />
            <p className="text-sm text-muted tabular-nums">{rangeLabel}</p>
          </div>
          <SummaryTiles query={summary} />
          <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
            <Card>
              <CardHeader
                title="Doanh thu"
                description={
                  revenue.data
                    ? `${formatVnd(revenue.data.total)} đã thu, theo ${revenue.data.groupBy === 'month' ? 'tháng' : 'ngày'}`
                    : 'Thanh toán thành công, giờ Việt Nam'
                }
              />
              <CardBody>
                {revenue.isPending ? (
                  <Skeleton className="h-72 w-full" />
                ) : revenue.isError ? (
                  <ErrorState message={errorMessage(revenue.error)} onRetry={() => revenue.refetch()} />
                ) : (
                  <RevenueChart report={revenue.data} />
                )}
              </CardBody>
            </Card>
            <BookingsByStatus summary={summary.data} />
          </div>
          <ExpiringCard
            report={expiring.data}
            pending={expiring.isPending}
            error={expiring.isError ? errorMessage(expiring.error) : null}
            onRetry={() => expiring.refetch()}
            days={days}
            onDaysChange={(d) => go({ days: d })}
          />
        </div>
      )}
    </>
  );
}

function SummaryTiles({ query }: { query: { data?: DashboardSummary; isPending: boolean; isError: boolean; error: unknown; refetch: () => unknown } }) {
  if (query.isPending) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-28 rounded-card" />
        ))}
      </div>
    );
  }
  if (query.isError || !query.data) return <ErrorState message={errorMessage(query.error)} onRetry={() => query.refetch()} />;
  const s = query.data;
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard
        label="Tiền thuê đã thu trong kỳ"
        value={formatVnd(s.revenue.collected)}
        hint={[
          `${s.revenue.paymentCount} lần thanh toán`,
          s.revenue.refunded > 0 && `đã hoàn ${formatVnd(s.revenue.refunded)}`,
          s.revenue.deposits > 0 && `cọc giữ thêm ${formatVnd(s.revenue.deposits)}`,
        ]
          .filter(Boolean)
          .join(' · ')}
      />
      <StatCard
        label="Ghế đang có người"
        value={
          <>
            {s.seats.occupiedNow}
            <span className="text-base font-medium text-muted">/{s.seats.total}</span>
          </>
        }
        hint={`Lấp đầy ${formatPercent(s.seats.occupancyRateNow)} lúc này · ${formatPercent(s.seats.occupancyRateInRange)} trong kỳ`}
      />
      <StatCard label="Khách đang thuê" value={s.tenantsNow} hint={`${s.activeBookingsNow} booking đang có hiệu lực`} />
      <Card className={s.pendingRefunds > 0 ? 'border-amber bg-amber-50 px-5 py-4' : 'px-5 py-4'}>
        <p className="text-sm text-muted">Cần hoàn tiền</p>
        <p className={`mt-1 font-display text-2xl font-semibold ${s.pendingRefunds > 0 ? 'text-amber-deep' : 'text-navy'}`}>{s.pendingRefunds}</p>
        <p className="mt-1 text-xs text-muted">
          {s.pendingRefunds > 0 ? (
            <Link href="/admin/bookings?status=CANCELLED" className="font-medium text-amber-deep hover:underline">
              Xem booking đã hủy
            </Link>
          ) : (
            'Không có khoản nào đang chờ hoàn'
          )}
        </p>
      </Card>
    </div>
  );
}

function BookingsByStatus({ summary }: { summary?: DashboardSummary }) {
  const counts = summary?.bookingsByStatus ?? {};
  const total = STATUS_ORDER.reduce((sum, key) => sum + (counts[key] ?? 0), 0);
  return (
    <Card>
      <CardHeader title="Booking tạo trong kỳ" description={summary ? `${total} booking, theo trạng thái hiện tại` : undefined} />
      <CardBody>
        {!summary ? (
          <Skeleton className="h-40 w-full" />
        ) : (
          <ul className="space-y-2.5 text-sm">
            {STATUS_ORDER.map((key) => {
              const count = counts[key] ?? 0;
              return (
                <li key={key}>
                  <Link
                    href={`/admin/bookings?status=${key}`}
                    className="-mx-2 flex items-center justify-between gap-3 rounded-md px-2 py-1 hover:bg-subtle"
                  >
                    <StatusBadge status={statusView(BOOKING_STATUS, key)} />
                    <span className="font-medium tabular-nums text-ink">{count}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </CardBody>
    </Card>
  );
}

function ExpiringCard({
  report,
  pending,
  error,
  onRetry,
  days,
  onDaysChange,
}: {
  report?: ExpiringReport;
  pending: boolean;
  error: string | null;
  onRetry: () => void;
  days: number;
  onDaysChange: (days: number) => void;
}) {
  return (
    <Card>
      <CardHeader
        title="Sắp hết hạn"
        description="Booking đang thuê kết thúc trong những ngày tới"
        actions={
          <div className="flex gap-1 rounded-lg bg-subtle p-1 text-sm">
            {EXPIRING_DAYS.map((d) => (
              <button
                key={d}
                type="button"
                aria-pressed={d === days}
                onClick={() => onDaysChange(d)}
                className={d === days ? 'rounded-md bg-white px-3 py-1 font-medium text-navy shadow-card' : 'rounded-md px-3 py-1 text-muted hover:text-ink'}
              >
                {d} ngày
              </button>
            ))}
          </div>
        }
      />
      <CardBody className="p-0">
        {pending ? (
          <div className="p-5">
            <Skeleton className="h-24 w-full" />
          </div>
        ) : error ? (
          <div className="p-5">
            <ErrorState message={error} onRetry={onRetry} />
          </div>
        ) : !report || report.items.length === 0 ? (
          <p className="px-5 py-8 text-center text-sm text-muted">Không có booking nào hết hạn trong {days} ngày tới.</p>
        ) : (
          <ul className="divide-y divide-line text-sm">
            {report.items.map((item) => {
              const left = daysLeft(item.endAt);
              const lastDay = formatDate(new Date(new Date(item.endAt).getTime() - 1));
              return (
                <li key={item.bookingId} className="grid gap-x-4 gap-y-1 px-5 py-3 sm:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_auto] sm:items-center">
                  <div className="min-w-0">
                    <Link href={`/admin/bookings/${item.bookingId}`} className="font-medium text-navy hover:underline">
                      {item.user.fullName}
                    </Link>
                    <p className="truncate text-xs text-muted">
                      {item.user.phone ?? item.user.email}
                    </p>
                  </div>
                  <div className="min-w-0">
                    <p className="text-ink">
                      {item.room.name} · {item.seatCode ? `Ghế ${item.seatCode}` : 'Nguyên phòng'}
                    </p>
                    <p className="text-xs text-muted">
                      {item.building.name} · <PriceTag amount={item.totalAmount} className="text-xs" />
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                    {item.renewalBookingId ? (
                      <Link href={`/admin/bookings/${item.renewalBookingId}`}>
                        <StatusBadge status={{ tone: 'available', label: 'Đã gia hạn' }} />
                      </Link>
                    ) : item.reminderSent ? (
                      <StatusBadge status={{ tone: 'inactive', label: 'Đã nhắc qua email' }} />
                    ) : null}
                    <span className={left <= 2 ? 'font-medium text-amber-deep' : 'text-muted'}>
                      {left <= 1 ? `Hết hạn ${lastDay}` : `Còn ${left} ngày · ${lastDay}`}
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </CardBody>
    </Card>
  );
}
