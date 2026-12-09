import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Skeleton } from '@/components/ui';
import { UserAdminDetail } from './user-admin-detail';

export const metadata: Metadata = { title: 'Tài khoản' };

export default function AdminUserPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-card" />}>
      <UserAdminDetail />
    </Suspense>
  );
}
