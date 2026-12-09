'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { FormAlert } from '@/components/auth/form-alert';
import { Button, Dialog, Field, Input, Select, useToast } from '@/components/ui';
import { adminApi } from '@/lib/api';
import { createUserFormSchema, ROLE_HINTS, type CreateUserForm } from '@/lib/admin/users';
import { applyApiErrors } from '@/lib/form-errors';
import { queryKeys } from '@/lib/query-keys';
import { ROLE_LABELS } from '@/lib/status';

const FORM_ID = 'create-user-form';

/** Tạo tài khoản (Admin), mặc định Manager. Mount khi mở nên form luôn trống. */
export function CreateUserDialog({ onClose }: { onClose: () => void }) {
  const toast = useToast();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    control,
    formState: { errors },
  } = useForm<CreateUserForm>({
    resolver: zodResolver(createUserFormSchema),
    defaultValues: { fullName: '', email: '', phone: '', password: '', role: 'MANAGER' },
  });
  const role = useWatch({ control, name: 'role' });

  const create = useMutation({
    mutationFn: (values: CreateUserForm) =>
      adminApi.createUser({
        fullName: values.fullName,
        email: values.email,
        phone: values.phone || undefined,
        password: values.password,
        role: values.role,
      }),
    onSuccess: (user) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.users.all });
      toast.success(`Đã tạo tài khoản ${user.email}`);
      onClose();
      router.push(`/admin/users/${user.id}`);
    },
    onError: (error) => setFormError(applyApiErrors(error, setError, ['fullName', 'email', 'phone', 'password', 'role'])),
  });

  return (
    <Dialog
      open
      onClose={onClose}
      title="Tạo tài khoản"
      description="Gửi email và mật khẩu cho người dùng qua kênh riêng; họ có thể đổi mật khẩu sau khi đăng nhập."
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={create.isPending}>
            Hủy
          </Button>
          <Button type="submit" form={FORM_ID} loading={create.isPending}>
            Tạo tài khoản
          </Button>
        </>
      }
    >
      <form
        id={FORM_ID}
        noValidate
        className="space-y-4"
        onSubmit={handleSubmit((values) => {
          setFormError(null);
          create.mutate(values);
        })}
      >
        <FormAlert message={formError} />
        <Field label="Họ tên" required error={errors.fullName?.message}>
          {(props) => <Input {...props} autoComplete="off" {...register('fullName')} />}
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Email" required error={errors.email?.message}>
            {(props) => <Input {...props} type="email" autoComplete="off" {...register('email')} />}
          </Field>
          <Field label="Số điện thoại" error={errors.phone?.message}>
            {(props) => <Input {...props} type="tel" autoComplete="off" {...register('phone')} />}
          </Field>
        </div>
        <Field label="Mật khẩu ban đầu" required error={errors.password?.message} hint="Tối thiểu 8 ký tự.">
          {(props) => <Input {...props} type="password" autoComplete="new-password" {...register('password')} />}
        </Field>
        <Field label="Vai trò" error={errors.role?.message} hint={ROLE_HINTS[role]}>
          {(props) => (
            <Select {...props} {...register('role')}>
              {(['MANAGER', 'ADMIN', 'USER'] as const).map((value) => (
                <option key={value} value={value}>
                  {ROLE_LABELS[value]}
                </option>
              ))}
            </Select>
          )}
        </Field>
      </form>
    </Dialog>
  );
}
