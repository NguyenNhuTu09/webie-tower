import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Skeleton } from '@/components/ui';
import { UserAdminList } from './user-admin-list';

export const metadata: Metadata = { title: 'Người dùng' };

export default function AdminUsersPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-card" />}>
      <UserAdminList />
    </Suspense>
  );
}
