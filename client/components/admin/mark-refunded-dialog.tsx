'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Button, Dialog, Field, Textarea, useToast } from '@/components/ui';
import { adminApi, errorMessage, type Payment } from '@/lib/api';
import { formatVnd } from '@/lib/format';
import { queryKeys } from '@/lib/query-keys';

/**
 * Ghi nhận đã hoàn tiền thủ công cho một lần thanh toán (Admin, Manager của tòa).
 * Mount khi mở (có key theo payment) nên ghi chú luôn bắt đầu trống.
 */
export function MarkRefundedDialog({ payment, onClose }: { payment: Payment; onClose: () => void }) {
  const [note, setNote] = useState('');
  const toast = useToast();
  const queryClient = useQueryClient();
  const mark = useMutation({
    mutationFn: () => adminApi.markRefunded(payment.id, note.trim() || undefined),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.bookings.payments(payment.bookingId) });
      // Hoàn cả lần thanh toán của booking đã hủy thì cọc trong đó cũng được ghi nhận đã hoàn.
      void queryClient.invalidateQueries({ queryKey: queryKeys.bookings.detail(payment.bookingId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.invoices.all });
      toast.success(`Đã ghi nhận hoàn ${formatVnd(payment.amount)}`);
      onClose();
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  return (
    <Dialog
      open
      onClose={onClose}
      title={`Đã hoàn ${formatVnd(payment.amount)} cho khách?`}
      description="Hệ thống không tự chuyển tiền. Chỉ bấm xác nhận sau khi bạn đã hoàn tiền cho khách (chuyển khoản, tiền mặt…)."
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={mark.isPending}>
            Để sau
          </Button>
          <Button loading={mark.isPending} onClick={() => mark.mutate()}>
            Xác nhận đã hoàn tiền
          </Button>
        </>
      }
    >
      <p className="mb-4 font-mono text-xs text-muted">Mã giao dịch gốc: {payment.orderCode}</p>
      <Field label="Ghi chú" hint="Không bắt buộc. Vd. hình thức hoàn, mã giao dịch hoàn tiền.">
        {(props) => <Textarea {...props} rows={3} maxLength={255} value={note} onChange={(e) => setNote(e.target.value)} />}
      </Field>
    </Dialog>
  );
}
