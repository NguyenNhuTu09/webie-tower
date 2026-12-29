import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Skeleton } from '@/components/ui';
import { InvoiceAdminList } from './invoice-admin-list';

export const metadata: Metadata = { title: 'Hóa đơn' };

export default function AdminInvoicesPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-card" />}>
      <InvoiceAdminList />
    </Suspense>
  );
}
