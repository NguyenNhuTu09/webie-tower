import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Skeleton } from '@/components/ui';
import { RoomView } from './room-view';

export const metadata: Metadata = { title: 'Chọn chỗ' };

export default function RoomPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto w-full max-w-6xl space-y-4 px-4 py-10 sm:px-6">
          <Skeleton className="h-10 w-1/3" />
          <Skeleton className="h-96 w-full rounded-card" />
        </div>
      }
    >
      <RoomView />
    </Suspense>
  );
}
