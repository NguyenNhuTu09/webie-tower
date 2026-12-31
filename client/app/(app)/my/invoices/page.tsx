import type { Metadata } from 'next';
import { Suspense } from 'react';
import { PageHeader, Skeleton } from '@/components/ui';
import { MyInvoiceList } from './my-invoice-list';

export const metadata: Metadata = { title: 'Hóa đơn của tôi' };

export default function MyInvoicesPage() {
  return (
    <>
      <PageHeader title="Hóa đơn của tôi" description="Mỗi lần đặt chỗ có một hóa đơn. Bản nháp sửa được thông tin xuất hóa đơn trước khi thanh toán." />
      <Suspense fallback={<Skeleton className="h-64 w-full rounded-card" />}>
        <MyInvoiceList />
      </Suspense>
    </>
  );
}
