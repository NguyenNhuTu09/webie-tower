import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Skeleton } from '@/components/ui';
import { DashboardView } from './dashboard-view';

export const metadata: Metadata = { title: 'Tổng quan' };

export default function AdminHomePage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-card" />}>
      <DashboardView />
    </Suspense>
  );
}
