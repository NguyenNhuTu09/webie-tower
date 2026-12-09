'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Card, CardBody, CardHeader, ErrorState, Input, Pagination, Skeleton, StatusBadge } from '@/components/ui';
import { adminApi, errorMessage } from '@/lib/api';
import { formatDate } from '@/lib/format';
import { queryKeys } from '@/lib/query-keys';

const LIMIT = 10;

/** Khách đang thuê hoặc đang giữ chỗ trong một tòa (GET /buildings/:id/tenants). */
export function TenantsCard({ buildingId }: { buildingId: number }) {
  const [search, setSearch] = useState('');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);

  // Tìm sau khi ngừng gõ 300ms
  useEffect(() => {
    const timer = setTimeout(() => {
      setQ(search.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const query = { q: q || undefined, page, limit: LIMIT };
  const { data, isPending, isError, error, refetch } = useQuery({
    queryKey: queryKeys.buildings.tenants(buildingId, query),
    queryFn: ({ signal }) => adminApi.listTenants(buildingId, query, signal),
    placeholderData: keepPreviousData,
  });

  return (
    <Card>
      <CardHeader
        title="Khách đang thuê"
        description={data ? `${data.total} khách đang thuê hoặc đang giữ chỗ` : undefined}
        actions={
          <Link href={`/admin/bookings?buildingId=${buildingId}`} className="text-sm font-medium text-teal hover:underline">
            Mọi booking của tòa
          </Link>
        }
      />
      <CardBody className="space-y-3">
        <Input
          type="search"
          aria-label="Tìm khách thuê"
          placeholder="Tìm theo tên, email, số điện thoại"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        {isPending ? (
          <Skeleton className="h-32 w-full" />
        ) : isError ? (
          <ErrorState message={errorMessage(error)} onRetry={() => refetch()} />
        ) : data.items.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted">{q ? 'Không có khách nào khớp từ khóa.' : 'Chưa có khách nào đang thuê trong tòa này.'}</p>
        ) : (
          <>
            <ul className={`-mx-5 divide-y divide-line border-t border-line text-sm ${data.total > data.limit ? "border-b" : "-mb-5"}`}>
              {data.items.map((t) => (
                <li key={t.userId} className="grid gap-x-4 gap-y-1 px-5 py-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)_auto]">
                  <div className="min-w-0">
                    <Link href={`/admin/bookings?userId=${t.userId}&buildingId=${buildingId}`} className="font-medium text-navy hover:underline">
                      {t.fullName}
                    </Link>
                    <p className="truncate text-xs text-muted">{t.email}</p>
                    {t.phone && <p className="text-xs tabular-nums text-muted">{t.phone}</p>}
                  </div>
                  <p className="min-w-0 text-ink">{t.places}</p>
                  <div className="flex flex-wrap items-start gap-1.5 sm:justify-end">
                    {t.activeBookings > 0 && <StatusBadge status={{ tone: 'booked', label: `${t.activeBookings} đang thuê` }} />}
                    {t.pendingBookings > 0 && <StatusBadge status={{ tone: 'held', label: `${t.pendingBookings} giữ chỗ` }} />}
                    <span className="w-full text-xs text-muted sm:text-right">đến {formatDate(new Date(new Date(t.lastEndAt).getTime() - 1))}</span>
                  </div>
                </li>
              ))}
            </ul>
            {data.total > data.limit && <Pagination page={data.page} limit={data.limit} total={data.total} onPageChange={setPage} />}
          </>
        )}
      </CardBody>
    </Card>
  );
}
