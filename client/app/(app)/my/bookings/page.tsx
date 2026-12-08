import type { Metadata } from 'next';
import { Suspense } from 'react';
import { PageHeader, Skeleton } from '@/components/ui';
import { MyBookingList } from './my-booking-list';

export const metadata: Metadata = { title: 'Booking của tôi' };

export default function MyBookingsPage() {
  return (
    <>
      <PageHeader title="Booking của tôi" description="Ghế và phòng bạn đang thuê, đang giữ chỗ hoặc đã thuê trước đây." />
      <Suspense fallback={<Skeleton className="h-64 w-full rounded-card" />}>
        <MyBookingList />
      </Suspense>
    </>
  );
}
