'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { BuildingCard } from '@/components/public/building-card';
import { EmptyState, ErrorState, Input, Pagination } from '@/components/ui';
import { catalogApi } from '@/lib/api';
import { queryKeys } from '@/lib/query-keys';
import { BuildingGridSkeleton } from '../featured-buildings';

const LIMIT = 12;

/** Danh sách tòa nhà, tìm theo tên / địa chỉ; từ khóa và trang giữ trên URL (?q=&page=). */
export function BuildingList() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const q = searchParams.get('q') ?? '';
  const page = Math.max(1, Number(searchParams.get('page')) || 1);
  const [text, setText] = useState(q);

  function setParams(next: { q?: string; page?: number }) {
    const params = new URLSearchParams(searchParams);
    if (next.q !== undefined) {
      if (next.q) params.set('q', next.q);
      else params.delete('q');
    }
    if (next.page !== undefined) {
      if (next.page > 1) params.set('page', String(next.page));
      else params.delete('page');
    }
    const search = params.toString();
    router.replace(search ? `${pathname}?${search}` : pathname, { scroll: false });
  }

  // Gõ xong 300ms mới tìm, tránh gọi API mỗi phím.
  useEffect(() => {
    if (text.trim() === q) return;
    const timer = setTimeout(() => setParams({ q: text.trim(), page: 1 }), 300);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text]);

  const query = { q: q || undefined, page, limit: LIMIT };
  const { data, isPending, isError, error, refetch } = useQuery({
    queryKey: queryKeys.buildings.list(query),
    queryFn: ({ signal }) => catalogApi.listBuildings(query, signal),
    placeholderData: keepPreviousData,
  });

  return (
    <div className="mt-8 space-y-6">
      <Input
        type="search"
        value={text}
        onChange={(event) => setText(event.target.value)}
        placeholder="Tìm theo tên hoặc địa chỉ"
        aria-label="Tìm tòa nhà"
        className="max-w-md"
      />
      {isPending ? (
        <BuildingGridSkeleton count={6} />
      ) : isError ? (
        <ErrorState message={error.message} onRetry={() => refetch()} />
      ) : data.items.length === 0 ? (
        <EmptyState
          title={q ? 'Không tìm thấy tòa nhà phù hợp' : 'Chưa có tòa nhà nào'}
          description={q ? 'Thử từ khóa khác hoặc xóa ô tìm kiếm.' : 'Tòa nhà mở bán sẽ hiện ở đây.'}
        />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {data.items.map((building) => (
              <BuildingCard key={building.id} building={building} />
            ))}
          </div>
          {data.total > data.limit && (
            <Pagination page={data.page} limit={data.limit} total={data.total} onPageChange={(p) => setParams({ page: p })} />
          )}
        </>
      )}
    </div>
  );
}
