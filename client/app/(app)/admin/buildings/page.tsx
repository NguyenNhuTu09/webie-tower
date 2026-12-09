import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Skeleton } from '@/components/ui';
import { BuildingAdminList } from './building-admin-list';

export const metadata: Metadata = { title: 'Tòa nhà' };

export default function AdminBuildingsPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-card" />}>
      <BuildingAdminList />
    </Suspense>
  );
}
