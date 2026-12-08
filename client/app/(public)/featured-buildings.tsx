'use client';

import { useQuery } from '@tanstack/react-query';
import { BuildingCard } from '@/components/public/building-card';
import { EmptyState, ErrorState, Skeleton } from '@/components/ui';
import { catalogApi } from '@/lib/api';
import { queryKeys } from '@/lib/query-keys';

export function FeaturedBuildings() {
  const query = { page: 1, limit: 3 };
  const { data, isPending, isError, error, refetch } = useQuery({
    queryKey: queryKeys.buildings.list(query),
    queryFn: ({ signal }) => catalogApi.listBuildings(query, signal),
  });

  if (isPending) return <BuildingGridSkeleton count={3} />;
  if (isError) return <ErrorState message={error.message} onRetry={() => refetch()} />;
  if (data.items.length === 0) return <EmptyState title="Chưa có tòa nhà nào" description="Tòa nhà mở bán sẽ hiện ở đây." />;

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {data.items.map((building) => (
        <BuildingCard key={building.id} building={building} />
      ))}
    </div>
  );
}

export function BuildingGridSkeleton({ count }: { count: number }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }, (_, i) => (
        <Skeleton key={i} className="h-64 rounded-card" />
      ))}
    </div>
  );
}
