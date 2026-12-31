'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { FormAlert } from '@/components/auth/form-alert';
import { Button, Dialog, Field, Input, Textarea, useToast } from '@/components/ui';
import { bookingsApi, type Invoice } from '@/lib/api';
import { applyApiErrors } from '@/lib/form-errors';
import { billingFormSchema, type BillingForm } from '@/lib/invoice';
import { queryKeys } from '@/lib/query-keys';

const FIELDS = ['name', 'company', 'taxCode', 'address', 'email', 'phone', 'note'] as const;

/** Sửa thông tin xuất hóa đơn của bản nháp. Chỉ gắn vào trang khi đang mở, để form luôn lấy dữ liệu mới. */
export function BillingDialog({ invoice, onClose }: { invoice: Invoice; onClose: () => void }) {
  const toast = useToast();
  const queryClient = useQueryClient();
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<BillingForm>({
    resolver: zodResolver(billingFormSchema),
    defaultValues: Object.fromEntries(FIELDS.map((key) => [key, invoice.billing[key] ?? ''])) as BillingForm,
  });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      const updated = await bookingsApi.updateInvoiceBilling(invoice.id, values);
      queryClient.setQueryData(queryKeys.invoices.detail(invoice.id), updated);
      toast.success('Đã lưu thông tin hóa đơn');
      onClose();
    } catch (error) {
      setFormError(applyApiErrors(error, setError, FIELDS));
      void queryClient.invalidateQueries({ queryKey: queryKeys.invoices.all });
    }
  });

  return (
    <Dialog
      open
      onClose={onClose}
      size="lg"
      title="Sửa thông tin hóa đơn"
      description="Số tiền và chỗ thuê lấy theo booking nên không sửa ở đây."
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={isSubmitting}>
            Đóng
          </Button>
          <Button loading={isSubmitting} onClick={onSubmit}>
            Lưu thông tin
          </Button>
        </>
      }
    >
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        <FormAlert message={formError} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Người mua" required error={errors.name?.message}>
            {(props) => <Input {...props} autoComplete="name" {...register('name')} />}
          </Field>
          <Field label="Email nhận hóa đơn" required error={errors.email?.message}>
            {(props) => <Input {...props} type="email" autoComplete="email" {...register('email')} />}
          </Field>
          <Field label="Tên công ty" error={errors.company?.message} hint="Để trống nếu xuất cho cá nhân.">
            {(props) => <Input {...props} autoComplete="organization" {...register('company')} />}
          </Field>
          <Field label="Mã số thuế" error={errors.taxCode?.message} hint="Bắt buộc khi xuất cho công ty.">
            {(props) => <Input {...props} inputMode="numeric" {...register('taxCode')} />}
          </Field>
          <Field label="Địa chỉ" error={errors.address?.message} hint="Bắt buộc khi xuất cho công ty.">
            {(props) => <Input {...props} autoComplete="street-address" {...register('address')} />}
          </Field>
          <Field label="Số điện thoại" error={errors.phone?.message}>
            {(props) => <Input {...props} type="tel" autoComplete="tel" {...register('phone')} />}
          </Field>
        </div>
        <Field label="Ghi chú" error={errors.note?.message}>
          {(props) => <Textarea {...props} maxLength={500} {...register('note')} />}
        </Field>
        <button type="submit" hidden />
      </form>
    </Dialog>
  );
}
