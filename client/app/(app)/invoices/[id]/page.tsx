import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Skeleton } from '@/components/ui';
import { InvoiceView } from './invoice-view';

export const metadata: Metadata = { title: 'Hóa đơn' };

export default function InvoicePage() {
  return (
    <Suspense fallback={<Skeleton className="h-[32rem] w-full max-w-3xl rounded-card" />}>
      <InvoiceView />
    </Suspense>
  );
}
