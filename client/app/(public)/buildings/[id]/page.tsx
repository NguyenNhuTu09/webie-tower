import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Skeleton } from '@/components/ui';
import { BuildingView } from './building-view';

export const metadata: Metadata = { title: 'Tòa nhà' };

export default function BuildingPage() {
  return (
    <Suspense fallback={<Skeleton className="h-64 rounded-none" />}>
      <BuildingView />
    </Suspense>
  );
}
