'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { HoldCountdown } from '@/components/bookings/hold-countdown';
import { Button, Card, CardBody, useToast } from '@/components/ui';
import { bookingsApi, errorMessage, type Invoice } from '@/lib/api';
import { formatVnd } from '@/lib/format';
import { queryKeys } from '@/lib/query-keys';
import { BillingDialog } from './billing-dialog';

/** Việc khách làm được với hóa đơn: nháp thì sửa / chốt / trả tiền, đã chốt thì mở lại hoặc trả tiền, còn lại chỉ xem. */
export function InvoiceActions({ invoice }: { invoice: Invoice }) {
  const [editing, setEditing] = useState(false);
  const toast = useToast();
  const queryClient = useQueryClient();
  const refresh = () => queryClient.invalidateQueries({ queryKey: queryKeys.invoices.all });

  const change = useMutation({
    mutationFn: (action: 'finalize' | 'reopen') => (action === 'finalize' ? bookingsApi.finalizeInvoice(invoice.id) : bookingsApi.reopenInvoice(invoice.id)),
    onSuccess: (updated) => {
      queryClient.setQueryData(queryKeys.invoices.detail(invoice.id), updated);
      toast.success(updated.status === 'UNPAID' ? `Đã chốt hóa đơn và gửi tới ${updated.billing.email}` : 'Hóa đơn đã về bản nháp');
      if (updated.status === 'DRAFT') setEditing(true);
    },
    onError: (error) => toast.error(errorMessage(error)),
    onSettled: refresh,
  });
  const pay = useMutation({
    mutationFn: () => bookingsApi.startPayment(invoice.bookingId),
    onSuccess: (payment) => {
      if (payment.checkoutUrl) window.location.assign(bookingsApi.checkoutHref(payment.checkoutUrl));
      else toast.error('Cổng thanh toán chưa trả link, vui lòng thử lại.');
    },
    onError: (error) => {
      toast.error(errorMessage(error));
      void refresh();
    },
  });

  const draft = invoice.status === 'DRAFT';
  if (!draft && invoice.status !== 'UNPAID') return null;
  const busy = change.isPending || pay.isPending;

  return (
    <Card className="mb-4 bg-amber-50 ring-amber/50 print:hidden">
      <CardBody className="space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-2">
          <div className="min-w-0 max-w-md">
            <p className="font-semibold text-amber-deep">{draft ? 'Bản nháp, bạn còn sửa được' : 'Đã chốt, chờ thanh toán'}</p>
            <p className="mt-1 text-sm text-muted">
              {draft
                ? 'Kiểm tra thông tin bên dưới. Chốt hóa đơn để nhận bản gửi qua email, hoặc thanh toán ngay.'
                : 'Thông tin đang khóa. Mở lại bản nháp nếu cần sửa trước khi thanh toán.'}
            </p>
          </div>
          {invoice.dueAt && (
            <p className="text-sm text-muted">
              Còn <HoldCountdown holdExpiresAt={invoice.dueAt} onExpire={refresh} className="text-lg font-semibold text-ink" /> để thanh toán
            </p>
          )}
        </div>
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
          <Button loading={pay.isPending} disabled={busy} onClick={() => pay.mutate()}>
            Thanh toán {formatVnd(invoice.amount)}
          </Button>
          {draft ? (
            <>
              <Button variant="secondary" disabled={busy} onClick={() => setEditing(true)}>
                Sửa thông tin
              </Button>
              <Button variant="secondary" loading={change.isPending} disabled={busy} onClick={() => change.mutate('finalize')}>
                Chốt và gửi email
              </Button>
            </>
          ) : (
            <Button variant="secondary" loading={change.isPending} disabled={busy} onClick={() => change.mutate('reopen')}>
              Mở lại để sửa
            </Button>
          )}
        </div>
      </CardBody>
      {editing && draft && <BillingDialog invoice={invoice} onClose={() => setEditing(false)} />}
    </Card>
  );
}
