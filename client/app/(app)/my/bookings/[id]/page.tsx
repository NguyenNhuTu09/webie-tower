import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Skeleton } from '@/components/ui';
import { MyBookingDetail } from './my-booking-detail';

export const metadata: Metadata = { title: 'Chi tiết booking' };

export default function MyBookingPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-card" />}>
      <MyBookingDetail />
    </Suspense>
  );
}
