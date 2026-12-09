'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { buttonClass, Card, CardBody } from '@/components/ui';

/**
 * Trang cổng thanh toán trả người dùng về (?orderCode=&result=SUCCESS|FAILED).
 * Bản tối giản: báo kết quả và đưa về Booking của tôi; hóa đơn và trạng thái chi tiết làm ở bước 6.
 */
export function PaymentResult() {
  const params = useSearchParams();
  const success = params.get('result') === 'SUCCESS';
  const orderCode = params.get('orderCode');

  return (
    <div className="mx-auto w-full max-w-md px-4 py-16">
      <Card className={success ? 'border-teal/40' : 'border-danger/30'}>
        <CardBody className="space-y-3">
          <h1 className={success ? 'text-2xl font-semibold text-teal' : 'text-2xl font-semibold text-danger'}>
            {success ? 'Thanh toán thành công' : 'Thanh toán chưa thành công'}
          </h1>
          <p className="text-sm text-muted">
            {success
              ? 'Booking của bạn đã được kích hoạt. Hệ thống có thể mất vài giây để cập nhật.'
              : 'Giao dịch chưa hoàn tất. Nếu chỗ vẫn còn trong thời gian giữ, bạn có thể thanh toán lại từ trang booking.'}
          </p>
          {orderCode && <p className="text-xs text-muted">Mã giao dịch: <span className="font-mono">{orderCode}</span></p>}
          <Link href="/my/bookings" className={buttonClass({ className: 'w-full' })}>
            Về Booking của tôi
          </Link>
        </CardBody>
      </Card>
    </div>
  );
}
