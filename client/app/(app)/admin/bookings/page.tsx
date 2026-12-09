import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Skeleton } from '@/components/ui';
import { BookingAdminList } from './booking-admin-list';

export const metadata: Metadata = { title: 'Booking' };

export default function AdminBookingsPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-card" />}>
      <BookingAdminList />
    </Suspense>
  );
}
