import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Skeleton } from '@/components/ui';
import { BuildingAdminDetail } from './building-admin-detail';

export const metadata: Metadata = { title: 'Quản lý tòa nhà' };

export default function AdminBuildingPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-card" />}>
      <BuildingAdminDetail />
    </Suspense>
  );
}
