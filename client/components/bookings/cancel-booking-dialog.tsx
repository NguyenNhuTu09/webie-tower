'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Button, Dialog, Field, Textarea, useToast } from '@/components/ui';
import { bookingsApi, type Booking } from '@/lib/api';
import { queryKeys } from '@/lib/query-keys';

/** Hộp thoại hủy booking (lý do không bắt buộc). Dùng chung cho khách và trang quản lý. */
export function CancelBookingDialog({
  booking,
  open,
  onClose,
  description = 'Chỗ sẽ được trả lại để người khác đặt.',
}: {
  booking: Booking;
  open: boolean;
  onClose: () => void;
  description?: string;
}) {
  const [reason, setReason] = useState('');
  const toast = useToast();
  const queryClient = useQueryClient();
  const cancel = useMutation({
    mutationFn: () => bookingsApi.cancelBooking(booking.id, reason.trim() || undefined),
    onSuccess: (updated) => {
      queryClient.setQueryData(queryKeys.bookings.detail(booking.id), updated);
      void queryClient.invalidateQueries({ queryKey: queryKeys.bookings.all });
      void queryClient.invalidateQueries({ queryKey: queryKeys.invoices.all });
      void queryClient.invalidateQueries({ queryKey: ['rooms'] });
      toast.success(`Đã hủy booking #${booking.id}`);
      setReason('');
      onClose();
    },
    onError: (error) => toast.error(error.message),
  });

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={`Hủy booking #${booking.id}?`}
      description={description}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={cancel.isPending}>
            Giữ lại
          </Button>
          <Button variant="danger" loading={cancel.isPending} onClick={() => cancel.mutate()}>
            Hủy booking
          </Button>
        </>
      }
    >
      <Field label="Lý do hủy" hint="Không bắt buộc, tối đa 255 ký tự.">
        {(props) => <Textarea {...props} maxLength={255} value={reason} onChange={(e) => setReason(e.target.value)} />}
      </Field>
    </Dialog>
  );
}
