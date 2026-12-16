'use client';

import { keepPreviousData, useQueries, useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useAuth } from '@/components/auth/auth-provider';
import { CreateBuildingDialog } from '@/components/admin/building-form-dialog';
import {
  Button,
  EmptyState,
  ErrorState,
  Input,
  PageHeader,
  Pagination,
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
import { catalogApi, type BuildingStatus } from '@/lib/api';
import { queryKeys } from '@/lib/query-keys';
import { BUILDING_STATUS, statusView } from '@/lib/status';

type StatusFilter = 'all' | BuildingStatus;
const STATUS_TABS: Array<{ value: StatusFilter; label: string }> = [
  { value: 'all', label: 'Tất cả' },
  { value: 'ACTIVE', label: 'Hoạt động' },
  { value: 'INACTIVE', label: 'Tạm ngừng' },
];
const LIMIT = 10;

/** /admin/buildings: Admin thấy mọi tòa, Manager chỉ tòa mình quản lý (managedOnly=true). */
export function BuildingAdminList() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'ADMIN';
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const q = searchParams.get('q') ?? '';
  const status = (STATUS_TABS.find((t) => t.value === searchParams.get('status'))?.value ?? 'all') as StatusFilter;
  const page = Math.max(1, Number(searchParams.get('page')) || 1);
  const [search, setSearch] = useState(q);
  const [createOpen, setCreateOpen] = useState(false);

  function go(next: { q?: string; status?: StatusFilter; page?: number }) {
    const params = new URLSearchParams();
    const nq = (next.q ?? q).trim();
    const ns = next.status ?? status;
    const np = next.page ?? 1;
    if (nq) params.set('q', nq);
    if (ns !== 'all') params.set('status', ns);
    if (np > 1) params.set('page', String(np));
    const s = params.toString();
    router.replace(s ? `${pathname}?${s}` : pathname, { scroll: false });
  }

  // Tìm kiếm sau khi ngừng gõ 300ms
  useEffect(() => {
    if (search.trim() === q) return;
    const timer = setTimeout(() => go({ q: search }), 300);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  const query = { managedOnly: 'true', q: q || undefined, status: status === 'all' ? undefined : status, page, limit: LIMIT };
  const counts = useQueries({
    queries: STATUS_TABS.map((t) => {
      const c = { ...query, status: t.value === 'all' ? undefined : t.value, page: 1, limit: 1 };
      return { queryKey: queryKeys.buildings.list(c), queryFn: ({ signal }: { signal: AbortSignal }) => catalogApi.listBuildings(c, signal), staleTime: 30_000 };
    }),
  });
  const { data, isPending, isError, error, refetch } = useQuery({
    queryKey: queryKeys.buildings.list(query),
    queryFn: ({ signal }) => catalogApi.listBuildings(query, signal),
    placeholderData: keepPreviousData,
  });

  const filtered = Boolean(q) || status !== 'all';

  return (
    <>
      <PageHeader
        title="Tòa nhà"
        description={isAdmin ? 'Tất cả tòa nhà trong hệ thống, kể cả tòa tạm ngừng.' : 'Các tòa nhà bạn đang quản lý.'}
        actions={isAdmin && <Button onClick={() => setCreateOpen(true)}>Thêm tòa nhà</Button>}
      />
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <Tabs value={status} onChange={(value) => go({ status: value })} items={STATUS_TABS.map((t, i) => ({ ...t, count: counts[i].data?.total }))} />
        <Input
          type="search"
          aria-label="Tìm tòa nhà"
          placeholder="Tìm theo tên hoặc địa chỉ"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full sm:w-72"
        />
      </div>

      {isPending ? (
        <Skeleton className="h-64 w-full rounded-card" />
      ) : isError ? (
        <ErrorState message={error.message} onRetry={() => refetch()} />
      ) : data.items.length === 0 ? (
        <EmptyState
          title={filtered ? 'Không có tòa nào khớp bộ lọc' : isAdmin ? 'Chưa có tòa nhà nào' : 'Bạn chưa được giao tòa nhà nào'}
          description={
            filtered
              ? 'Thử từ khóa khác hoặc bỏ bộ lọc trạng thái.'
              : isAdmin
                ? 'Thêm tòa nhà đầu tiên, sau đó thêm tầng và phòng.'
                : 'Liên hệ Admin để được gán làm Manager của một tòa.'
          }
          action={isAdmin && !filtered ? <Button size="sm" onClick={() => setCreateOpen(true)}>Thêm tòa nhà</Button> : undefined}
        />
      ) : (
        <>
          <div className="hidden md:block">
            <Table>
              <THead>
                <tr>
                  <TH>Tòa nhà</TH>
                  <TH>Manager</TH>
                  <TH className="text-right">Tầng</TH>
                  <TH className="text-right">Ghế trống</TH>
                  <TH>Trạng thái</TH>
                </tr>
              </THead>
              <TBody>
                {data.items.map((b) => (
                  <TR key={b.id} className="cursor-pointer" onClick={() => router.push(`/admin/buildings/${b.id}`)}>
                    <TD>
                      <Link href={`/admin/buildings/${b.id}`} className="font-semibold text-navy hover:underline" onClick={(e) => e.stopPropagation()}>
                        {b.name}
                      </Link>
                      <span className="block text-xs text-muted">{b.address}</span>
                    </TD>
                    <TD className="text-muted">{b.manager?.fullName ?? <span className="italic">Chưa gán</span>}</TD>
                    <TD className="text-right tabular-nums">{b.floorCount}</TD>
                    <TD className="text-right tabular-nums">
                      {b.availableSeatCount}
                      <span className="text-muted">/{b.seatCount}</span>
                    </TD>
                    <TD>
                      <StatusBadge status={statusView(BUILDING_STATUS, b.status)} />
                    </TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          </div>
          <ul className="space-y-3 md:hidden">
            {data.items.map((b) => (
              <li key={b.id}>
                <Link href={`/admin/buildings/${b.id}`} className="block space-y-1 rounded-card bg-white shadow-card ring-1 ring-ink/[0.04] p-4">
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-semibold text-navy">{b.name}</span>
                    <StatusBadge status={statusView(BUILDING_STATUS, b.status)} />
                  </div>
                  <p className="text-sm text-muted">{b.address}</p>
                  <p className="text-sm">
                    {b.floorCount} tầng · {b.availableSeatCount}/{b.seatCount} ghế trống · {b.manager?.fullName ?? 'Chưa gán Manager'}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
          {data.total > data.limit && <Pagination page={data.page} limit={data.limit} total={data.total} onPageChange={(p) => go({ page: p })} />}
        </>
      )}
      {isAdmin && <CreateBuildingDialog open={createOpen} onClose={() => setCreateOpen(false)} />}
    </>
  );
}
