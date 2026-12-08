import type { Metadata } from 'next';
import { EmptyState, PageHeader } from '@/components/ui';

export const metadata: Metadata = { title: 'Tổng quan' };

/** Dashboard gắn API ở bước 10. */
export default function AdminHomePage() {
  return (
    <>
      <PageHeader title="Tổng quan" description="Doanh thu, tỷ lệ lấp đầy và booking sắp hết hạn." />
      <EmptyState title="Dashboard đang được xây dựng" description="Số liệu tổng quan sẽ hiện ở đây." />
    </>
  );
}
