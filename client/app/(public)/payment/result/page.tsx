import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Skeleton } from '@/components/ui';
import { PaymentResult } from './payment-result';

export const metadata: Metadata = { title: 'Kết quả thanh toán' };

export default function PaymentResultPage() {
  return (
    <Suspense fallback={<Skeleton className="mx-auto mt-16 h-48 w-full max-w-md rounded-card" />}>
      <PaymentResult />
    </Suspense>
  );
}
