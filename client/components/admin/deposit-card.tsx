'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Button, Card, CardBody, CardHeader, Dialog, Field, PriceTag, Textarea, useToast } from '@/components/ui';
import { adminApi, errorMessage, type Booking } from '@/lib/api';
import { formatDateTime, formatVnd } from '@/lib/format';
import { queryKeys } from '@/lib/query-keys';

/**
 * Tiền cọc của booking dài hạn (trang quản trị): trạng thái hoàn cọc và nút ghi nhận đã hoàn
 * khi hợp đồng đã kết thúc hoặc bị hủy. Hệ thống không tự chuyển tiền.
 */
export function DepositCard({ booking }: { booking: Booking }) {
  const [open, setOpen] = useState(false);
  const ended = booking.status === 'EXPIRED' || booking.status === 'CANCELLED';
  // Booking hủy khi chưa thanh toán thì chưa thu cọc; server kiểm tra lại bằng lần thanh toán thành công.
  const unpaidCancel = booking.status === 'CANCELLED' && booking.holdExpiresAt !== null;

  let body: string;
  if (booking.depositRefundedAt) {
    body = `Đã hoàn lúc ${formatDateTime(booking.depositRefundedAt)}.${booking.depositRefundNote ? ` ${booking.depositRefundNote}` : ''}`;
  } else if (booking.status === 'ACTIVE') {
    body = 'Khách đã trả cọc cùng tiền thuê. Hoàn cọc sau khi hợp đồng kết thúc và đã kiểm tra chỗ thuê.';
  } else if (ended && !unpaidCancel) {
    body = 'Hợp đồng đã kết thúc. Sau khi chuyển trả cọc cho khách, ghi nhận lại ở đây.';
  } else {
    body = 'Cọc được thu cùng tiền thuê khi khách thanh toán.';
  }

  return (
    <Card>
      <CardHeader title="Tiền cọc" actions={<PriceTag amount={booking.depositAmount} className="font-semibold" />} />
      <CardBody className="space-y-3 text-sm">
        <p className="text-muted">{body}</p>
        {ended && !unpaidCancel && !booking.depositRefundedAt && (
          <Button size="sm" variant="secondary" className="w-full" onClick={() => setOpen(true)}>
            Ghi nhận đã hoàn cọc
          </Button>
        )}
      </CardBody>
      {open && <RefundDepositDialog booking={booking} onClose={() => setOpen(false)} />}
    </Card>
  );
}

function RefundDepositDialog({ booking, onClose }: { booking: Booking; onClose: () => void }) {
  const [note, setNote] = useState('');
  const toast = useToast();
  const queryClient = useQueryClient();
  const refund = useMutation({
    mutationFn: () => adminApi.refundDeposit(booking.id, note.trim() || undefined),
    onSuccess: (updated) => {
      queryClient.setQueryData(queryKeys.bookings.detail(booking.id), updated);
      void queryClient.invalidateQueries({ queryKey: ['bookings', 'staff'] });
      toast.success(`Đã ghi nhận hoàn cọc ${formatVnd(booking.depositAmount)}`);
      onClose();
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  return (
    <Dialog
      open
      onClose={onClose}
      title={`Đã hoàn ${formatVnd(booking.depositAmount)} tiền cọc?`}
      description="Hệ thống không tự chuyển tiền. Chỉ xác nhận sau khi bạn đã trả cọc cho khách."
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={refund.isPending}>
            Để sau
          </Button>
          <Button loading={refund.isPending} onClick={() => refund.mutate()}>
            Xác nhận đã hoàn cọc
          </Button>
        </>
      }
    >
      <Field label="Ghi chú" hint="Không bắt buộc. Vd. hình thức hoàn, khoản khấu trừ.">
        {(props) => <Textarea {...props} rows={3} maxLength={255} value={note} onChange={(e) => setNote(e.target.value)} />}
      </Field>
    </Dialog>
  );
}
