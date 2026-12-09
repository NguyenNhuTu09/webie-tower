import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Skeleton } from '@/components/ui';
import { getPublicBuilding, metaDescription } from '@/lib/seo';
import { BuildingView } from './building-view';

export async function generateMetadata({ params }: PageProps<'/buildings/[id]'>): Promise<Metadata> {
  const { id } = await params;
  const building = Number(id) > 0 ? await getPublicBuilding(Number(id)) : null;
  if (!building) return { title: 'Tòa nhà' };
  const description = metaDescription(
    `${building.address}. ${building.availableSeatCount}/${building.seatCount} ghế đang trống. ${building.description ?? 'Thuê ghế, thuê phòng theo ngày, tuần, tháng hoặc năm.'}`,
  );
  return {
    title: building.name,
    description,
    alternates: { canonical: `/buildings/${building.id}` },
    openGraph: { title: building.name, description, url: `/buildings/${building.id}` },
  };
}

export default function BuildingPage() {
  return (
    <Suspense fallback={<Skeleton className="h-64 rounded-none" />}>
      <BuildingView />
    </Suspense>
  );
}
