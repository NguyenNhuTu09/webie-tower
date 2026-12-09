import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Skeleton } from '@/components/ui';
import { RoomAdminDetail } from './room-admin-detail';

export const metadata: Metadata = { title: 'Quản lý phòng' };

export default function AdminRoomPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-card" />}>
      <RoomAdminDetail />
    </Suspense>
  );
}
