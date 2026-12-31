'use client';

import { keepPreviousData, useQueries, useQuery } from '@tanstack/react-query';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { StaffInvoiceTable } from '@/components/admin/staff-invoice-table';
import { useAuth } from '@/components/auth/auth-provider';
import { DateInput, EmptyState, ErrorState, Field, Input, PageHeader, Pagination, Select, Skeleton, StatCard, Tabs } from '@/components/ui';
import { adminApi, catalogApi, errorMessage, type StaffInvoice } from '@/lib/api';
import { formatVnd } from '@/lib/format';
import { queryKeys } from '@/lib/query-keys';

type StatusFilter = 'all' | StaffInvoice['status'];
const STATUS_TABS: Array<{ value: StatusFilter; label: string }> = [
  { value: 'all', label: 'Tất cả' },
  { value: 'PAID', label: 'Đã thu' },
  { value: 'REFUND_DUE', label: 'Cần hoàn tiền' },
  { value: 'REFUNDED', label: 'Đã hoàn tiền' },
];
const LIMIT = 20;
const BUILDINGS_QUERY = { managedOnly: 'true', limit: 100 };
const FILTER_KEYS = ['q', 'status', 'buildingId', 'from', 'to'] as const;
type Filters = Partial<Record<(typeof FILTER_KEYS)[number], string>> & { page?: number };

const positive = (value: string | null) => (value && Number(value) > 0 ? Number(value) : undefined);
const isoDate = (value: string | null) => (value && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : undefined);

/** /admin/invoices: Admin thấy mọi hóa đơn, Manager chỉ hóa đơn thuộc tòa mình quản lý (backend lọc). */
export function InvoiceAdminList() {
  const { user } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const current: Filters = Object.fromEntries(FILTER_KEYS.map((key) => [key, searchParams.get(key) ?? ''])) as Filters;
  const status = STATUS_TABS.find((t) => t.value === current.status)?.value ?? 'all';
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
  const from = isoDate(searchParams.get('from'));
  const to = isoDate(searchParams.get('to'));
  const query = { q: current.q || undefined, status: status === 'all' ? undefined : status, buildingId, from, to, page, limit: LIMIT };
  const { data, isPending, isError, error, refetch } = useQuery({
    queryKey: queryKeys.invoices.staff(query),
    queryFn: ({ signal }) => adminApi.listInvoices(query, signal),
    placeholderData: keepPreviousData,
  });
  // Số hóa đơn mỗi tình trạng với cùng bộ lọc (limit 1, chỉ lấy total) để hiện ô đếm trên tab.
  const counts = useQueries({
    queries: STATUS_TABS.map((t) => {
      const q = { ...query, status: t.value === 'all' ? undefined : t.value, page: 1, limit: 1 };
      return { queryKey: queryKeys.invoices.staff(q), queryFn: ({ signal }: { signal: AbortSignal }) => adminApi.listInvoices(q, signal), staleTime: 30_000 };
    }),
  });
  const buildings = useQuery({
    queryKey: queryKeys.buildings.list(BUILDINGS_QUERY),
    queryFn: ({ signal }) => catalogApi.listBuildings(BUILDINGS_QUERY, signal),
  });

  const filtered = Boolean(current.q || buildingId || from || to) || status !== 'all';

  return (
    <>
      <PageHeader
        title="Hóa đơn"
        count={data?.total}
        description={user?.role === 'ADMIN' ? 'Mọi hóa đơn trong hệ thống, mới nhất trước.' : 'Hóa đơn thuộc các tòa bạn quản lý, mới nhất trước.'}
      />
      <Tabs value={status} onChange={(value) => go({ status: value })} items={STATUS_TABS.map((t, i) => ({ ...t, count: counts[i].data?.total }))} className="mb-4" />
      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_10rem_10rem_auto] lg:items-end">
        <Field label="Tìm hóa đơn" className="col-span-2 lg:col-span-1">
          {(props) => (
            <Input {...props} type="search" maxLength={100} placeholder="Số hóa đơn, email hoặc họ tên" value={search} onChange={(e) => setSearch(e.target.value)} />
          )}
        </Field>
        <Field label="Tòa nhà" className="col-span-2 lg:col-span-1">
          {(props) => (
            <Select {...props} value={buildingId ? String(buildingId) : ''} onChange={(e) => go({ buildingId: e.target.value })}>
              <option value="">Tất cả tòa</option>
              {buildings.data?.items.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label="Lập từ ngày">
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

      {isPending ? (
        <Skeleton className="h-64 w-full rounded-card" />
      ) : isError ? (
        <ErrorState message={errorMessage(error)} onRetry={() => refetch()} />
      ) : data.items.length === 0 ? (
        <EmptyState
          title={filtered ? 'Không có hóa đơn nào khớp bộ lọc' : 'Chưa có hóa đơn nào'}
          description={filtered ? 'Thử bỏ bớt bộ lọc hoặc đổi khoảng ngày.' : 'Hóa đơn hiện ở đây khi khách thanh toán thành công.'}
        />
      ) : (
        <>
          <div className="mb-4 grid gap-4 sm:grid-cols-3">
            <StatCard tone="highlight" label="Tổng tiền hóa đơn" value={formatVnd(data.totals.amount)} hint={`${data.total.toLocaleString('vi-VN')} hóa đơn${filtered ? ' khớp bộ lọc' : ', kể cả đã hoàn tiền'}`} />
            <StatCard label="Tiền thuê" value={formatVnd(data.totals.rentAmount)} />
            <StatCard label="Tiền cọc" value={formatVnd(data.totals.depositAmount)} hint="Hoàn lại khi kết thúc hợp đồng" />
          </div>
          <StaffInvoiceTable invoices={data.items} />
          {data.total > data.limit && <Pagination page={data.page} limit={data.limit} total={data.total} onPageChange={(p) => go({ page: p })} />}
        </>
      )}
    </>
  );
}
