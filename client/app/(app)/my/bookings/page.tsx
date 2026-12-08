import type { Metadata } from 'next';
import Link from 'next/link';
import { buttonClass, EmptyState, PageHeader } from '@/components/ui';

export const metadata: Metadata = { title: 'Booking của tôi' };

/** Danh sách booking gắn API ở bước 5. */
export default function MyBookingsPage() {
  return (
    <>
      <PageHeader title="Booking của tôi" description="Ghế và phòng bạn đang thuê, đang giữ chỗ hoặc đã thuê trước đây." />
      <EmptyState
        title="Chưa có booking nào"
        description="Chọn một tòa nhà để xem chỗ trống và đặt ghế."
        action={
          <Link href="/buildings" className={buttonClass({ size: 'sm' })}>
            Tìm chỗ
          </Link>
        }
      />
    </>
  );
}
