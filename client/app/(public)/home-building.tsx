'use client';

import { useQuery } from '@tanstack/react-query';
import { FacadeExplorer } from '@/components/plan/facade-explorer';
import { ErrorState, Skeleton } from '@/components/ui';
import { catalogApi } from '@/lib/api';
import { queryKeys } from '@/lib/query-keys';
import { BuildingExplorer } from './building-explorer';

/**
 * Khối tòa nhà ở trang chủ: tòa có ảnh mặt tiền thì hiện mặt tiền bấm theo tầng (dẫn vào sơ đồ tầng);
 * chưa tòa nào có ảnh thì giữ mặt tiền vẽ bằng ô cửa (BuildingExplorer).
 */
export function HomeBuilding() {
  const list = { page: 1, limit: 10 };
  const buildings = useQuery({
    queryKey: queryKeys.buildings.list(list),
    queryFn: ({ signal }) => catalogApi.listBuildings(list, signal),
  });
  const withFacade = buildings.data?.items.find((b) => b.facade !== null && b.status === 'ACTIVE');
  const building = useQuery({
    queryKey: queryKeys.buildings.detail(withFacade?.id ?? 0),
    queryFn: ({ signal }) => catalogApi.getBuilding(withFacade!.id, signal),
    enabled: !!withFacade,
  });

  if (buildings.isError || building.isError) {
    return <ErrorState message="Chưa tải được thông tin tòa nhà." onRetry={() => (buildings.isError ? buildings.refetch() : building.refetch())} />;
  }
  if (buildings.isPending) return <Skeleton className="h-[28rem] w-full rounded-card" />;
  if (!withFacade) return <BuildingExplorer />;
  if (!building.data?.facade) return <Skeleton className="h-[28rem] w-full rounded-card" />;
  return (
    <FacadeExplorer
      buildingId={building.data.id}
      buildingName={building.data.name}
      facade={building.data.facade}
      floors={building.data.floors}
      title={building.data.name}
    />
  );
}
