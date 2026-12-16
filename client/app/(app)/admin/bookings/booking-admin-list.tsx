'use client';

import { keepPreviousData, useQueries, useQuery } from '@tanstack/react-query';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useAuth } from '@/components/auth/auth-provider';
import { StaffBookingTable } from '@/components/admin/staff-booking-table';
import { DateInput, EmptyState, ErrorState, Field, Input, PageHeader, Pagination, Select, Skeleton, Tabs } from '@/components/ui';
import { adminApi, catalogApi, type BookingStatus } from '@/lib/api';
import { queryKeys } from '@/lib/query-keys';

type StatusFilter = 'all' | BookingStatus;
const STATUS_TABS: Array<{ value: StatusFilter; label: string }> = [
  { value: 'all', label: 'Tất cả' },
  { value: 'ACTIVE', label: 'Đang thuê' },
  { value: 'PENDING_PAYMENT', label: 'Chờ thanh toán' },
  { value: 'HOLD', label: 'Giữ chỗ' },
  { value: 'EXPIRED', label: 'Hết hạn' },
  { value: 'CANCELLED', label: 'Đã hủy' },
];
const LIMIT = 20;
const BUILDINGS_QUERY = { managedOnly: 'true', limit: 100 };
const FILTER_KEYS = ['q', 'status', 'buildingId', 'roomId', 'userId', 'from', 'to'] as const;
type Filters = Partial<Record<(typeof FILTER_KEYS)[number], string>> & { page?: number };

const positive = (value: string | null) => (value && Number(value) > 0 ? Number(value) : undefined);
const isoDate = (value: string | null) => (value && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : undefined);

/** /admin/bookings: Admin thấy mọi booking, Manager chỉ booking trong tòa mình quản lý (backend lọc). */
export function BookingAdminList() {
  const { user } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const current: Filters = Object.fromEntries(FILTER_KEYS.map((key) => [key, searchParams.get(key) ?? ''])) as Filters;
  const status = (STATUS_TABS.find((t) => t.value === current.status)?.value ?? 'all') as StatusFilter;
  const page = Math.max(1, Number(searchParams.get('page')) || 1);
  const [search, setSearch] = useState(current.q ?? '');

  function go(next: Filters) {
    const merged: Filters = { ...current, ...next };
    const params = new URLSearchParams();
    for (const key of FILTER_KEYS) {
      const value = merged[key]?.trim();
      if (value && !(key === 'status' && value === 'all')) params.set(key, value);
    }
    if ((next.page ?? 1) > 1) params.set('page', String(next.page));
    const s = params.toString();
    router.replace(s ? `${pathname}?${s}` : pathname, { scroll: false });
  }

  // Tìm kiếm sau khi ngừng gõ 300ms
  useEffect(() => {
    if (search.trim() === (current.q ?? '')) return;
    const timer = setTimeout(() => go({ q: search }), 300);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  const buildingId = positive(searchParams.get('buildingId'));
  const roomId = positive(searchParams.get('roomId'));
  const userId = positive(searchParams.get('userId'));
  const from = isoDate(searchParams.get('from'));
  const to = isoDate(searchParams.get('to'));
  const query = {
    q: current.q || undefined,
    status: status === 'all' ? undefined : status,
    buildingId,
    roomId,
    userId,
    from,
    to,
    page,
    limit: LIMIT,
  };
  const { data, isPending, isError, error, refetch } = useQuery({
    queryKey: queryKeys.bookings.staff(query),
    queryFn: ({ signal }) => adminApi.listBookings(query, signal),
    placeholderData: keepPreviousData,
  });
  // Số booking mỗi trạng thái với cùng bộ lọc (limit 1, chỉ lấy total) để hiện ô đếm trên tab.
  const counts = useQueries({
    queries: STATUS_TABS.map((t) => {
      const q = { ...query, status: t.value === 'all' ? undefined : t.value, page: 1, limit: 1 };
      return { queryKey: queryKeys.bookings.staff(q), queryFn: ({ signal }: { signal: AbortSignal }) => adminApi.listBookings(q, signal), staleTime: 30_000 };
    }),
  });
  const buildings = useQuery({
    queryKey: queryKeys.buildings.list(BUILDINGS_QUERY),
    queryFn: ({ signal }) => catalogApi.listBuildings(BUILDINGS_QUERY, signal),
  });

  const filtered = Boolean(current.q || buildingId || roomId || userId || from || to) || status !== 'all';
  const isAdmin = user?.role === 'ADMIN';
  // Lọc theo phòng / khách đến từ link ở trang khác; chỉ hiện nhãn và nút bỏ lọc
  const first = data?.items[0];
  const chips: Array<{ label: string; clear: Filters }> = [];
  if (roomId) chips.push({ label: `Phòng: ${first?.room.id === roomId ? first.room.name : `#${roomId}`}`, clear: { roomId: '' } });
  if (userId) chips.push({ label: `Khách: ${first?.userId === userId ? first.user.fullName : `#${userId}`}`, clear: { userId: '' } });

  return (
    <>
      <PageHeader
        title="Booking"
        count={data?.total}
        description={isAdmin ? 'Mọi booking trong hệ thống, mới nhất trước.' : 'Booking trong các tòa bạn quản lý, mới nhất trước.'}
      />
      <Tabs value={status} onChange={(value) => go({ status: value })} items={STATUS_TABS.map((t, i) => ({ ...t, count: counts[i].data?.total }))} className="mb-4" />
      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_10rem_10rem_auto] lg:items-end">
        <Field label="Tìm khách" className="col-span-2 lg:col-span-1">
          {(props) => (
            <Input {...props} type="search" placeholder="Email hoặc họ tên" value={search} onChange={(e) => setSearch(e.target.value)} />
          )}
        </Field>
        <Field label="Tòa nhà" className="col-span-2 lg:col-span-1">
          {(props) => (
            <Select {...props} value={buildingId ? String(buildingId) : ''} onChange={(e) => go({ buildingId: e.target.value, roomId: '' })}>
              <option value="">Tất cả tòa</option>
              {buildings.data?.items.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label="Từ ngày">
          {(props) => <DateInput key={`from-${from ?? ''}`} {...props} value={from ?? ''} max={to} onValueChange={(value) => go({ from: value })} />}
        </Field>
        <Field label="Đến ngày">
          {(props) => <DateInput key={`to-${to ?? ''}`} {...props} value={to ?? ''} min={from} onValueChange={(value) => go({ to: value })} />}
        </Field>
        {filtered && (
          <div className="col-span-2 flex items-center lg:col-span-1 lg:h-10">
            <button
              type="button"
              className="text-sm font-medium text-muted hover:text-navy"
              onClick={() => {
                setSearch('');
                router.replace(pathname, { scroll: false });
              }}
            >
              Xóa bộ lọc
            </button>
          </div>
        )}
      </div>
      {chips.length > 0 && (
        <div className="mb-4 flex flex-wrap gap-2">
          {chips.map((chip) => (
            <span key={chip.label} className="inline-flex items-center gap-1.5 rounded-full border border-line bg-subtle py-1 pr-1.5 pl-3 text-sm text-ink">
              {chip.label}
              <button
                type="button"
                aria-label={`Bỏ lọc ${chip.label}`}
                className="grid size-5 place-items-center rounded-full text-muted hover:bg-white hover:text-ink"
                onClick={() => go(chip.clear)}
              >
                ×
              </button>
            </span>
          ))}
        </div>
      )}
      {(from || to) && (
        <p className="mb-4 text-xs text-muted">Hiện booking có ngày sử dụng nằm trong khoảng đã chọn (tính cả hai ngày).</p>
      )}

      {isPending ? (
        <Skeleton className="h-64 w-full rounded-card" />
      ) : isError ? (
        <ErrorState message={error.message} onRetry={() => refetch()} />
      ) : data.items.length === 0 ? (
        <EmptyState
          title={filtered ? 'Không có booking nào khớp bộ lọc' : 'Chưa có booking nào'}
          description={filtered ? 'Thử bỏ bớt bộ lọc hoặc đổi khoảng ngày.' : 'Booking của khách sẽ hiện ở đây ngay khi họ giữ chỗ.'}
        />
      ) : (
        <>
          <p className="mb-2 text-sm text-muted">{data.total.toLocaleString('vi-VN')} booking</p>
          <StaffBookingTable bookings={data.items} />
          {data.total > data.limit && <Pagination page={data.page} limit={data.limit} total={data.total} onPageChange={(p) => go({ page: p })} />}
        </>
      )}
    </>
  );
}
