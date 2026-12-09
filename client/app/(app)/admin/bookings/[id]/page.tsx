import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Skeleton } from '@/components/ui';
import { BookingAdminDetail } from './booking-admin-detail';

export const metadata: Metadata = { title: 'Chi tiết booking' };

export default function AdminBookingPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-card" />}>
      <BookingAdminDetail />
    </Suspense>
  );
}
