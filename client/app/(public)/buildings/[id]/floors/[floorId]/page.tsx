import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Skeleton } from '@/components/ui';
import { getPublicBuilding, metaDescription } from '@/lib/seo';
import { FloorView } from './floor-view';

export async function generateMetadata({ params }: PageProps<'/buildings/[id]/floors/[floorId]'>): Promise<Metadata> {
  const { id, floorId } = await params;
  const building = Number(id) > 0 ? await getPublicBuilding(Number(id)) : null;
  const floor = building?.floors.find((f) => f.id === Number(floorId));
  if (!building || !floor) return { title: 'Sơ đồ tầng' };
  const title = `${floor.name} · ${building.name}`;
  const description = metaDescription(
    `${floor.description ?? floor.name}. ${floor.isBookable ? `${floor.availableSeatCount}/${floor.seatCount} ghế đang trống. Chọn chỗ ngay trên sơ đồ.` : 'Tầng tiện ích, chỉ để xem.'}`,
  );
  return {
    title,
    description,
    alternates: { canonical: `/buildings/${building.id}/floors/${floor.id}` },
    openGraph: { title, description, url: `/buildings/${building.id}/floors/${floor.id}` },
  };
}

export default function FloorPage() {
  return (
    <Suspense fallback={<Skeleton className="h-[32rem] rounded-none" />}>
      <FloorView />
    </Suspense>
  );
}
