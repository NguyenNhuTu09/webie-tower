'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useAuth } from '@/components/auth/auth-provider';
import { FormAlert } from '@/components/auth/form-alert';
import { Badge, Button, Card, CardBody, CardHeader, Field, Input, useToast } from '@/components/ui';
import { ApiError, authApi, type User } from '@/lib/api';
import { passwordFormSchema, profileFormSchema, type PasswordForm, type ProfileForm } from '@/lib/auth/schemas';
import { applyApiErrors } from '@/lib/form-errors';
import { formatDate } from '@/lib/format';
import { ROLE_LABELS } from '@/lib/status';

export function AccountForms() {
  const { user } = useAuth();
  if (!user) return null;
  return (
    <div className="grid max-w-5xl gap-6 lg:grid-cols-2">
      <ProfileCard user={user} />
      <PasswordCard email={user.email} />
    </div>
  );
}

function ProfileCard({ user }: { user: User }) {
  const { setUser } = useAuth();
  const toast = useToast();
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<ProfileForm>({
    resolver: zodResolver(profileFormSchema),
    defaultValues: { fullName: user.fullName, phone: user.phone ?? '' },
  });

  const onSubmit = handleSubmit(async ({ fullName, phone }) => {
    setFormError(null);
    try {
      const updated = await authApi.updateMe({ fullName, phone: phone || null });
      setUser(updated);
      reset({ fullName: updated.fullName, phone: updated.phone ?? '' });
      toast.success('Đã lưu thông tin tài khoản');
    } catch (error) {
      setFormError(applyApiErrors(error, setError, ['fullName', 'phone']));
    }
  });

  return (
    <Card>
      <CardHeader title="Thông tin cá nhân" description={`Tham gia từ ${formatDate(user.createdAt)}`} actions={<Badge>{ROLE_LABELS[user.role]}</Badge>} />
      <CardBody>
        <form onSubmit={onSubmit} noValidate className="space-y-4">
          <FormAlert message={formError} />
          <Field label="Email" hint="Email dùng để đăng nhập, không đổi được.">
            {(props) => <Input {...props} value={user.email} disabled readOnly />}
          </Field>
          <Field label="Họ tên" required error={errors.fullName?.message}>
            {(props) => <Input {...props} autoComplete="name" {...register('fullName')} />}
          </Field>
          <Field label="Số điện thoại" error={errors.phone?.message} hint="Để trống nếu không muốn lưu.">
            {(props) => <Input {...props} type="tel" autoComplete="tel" {...register('phone')} />}
          </Field>
          <div className="flex justify-end">
            <Button type="submit" variant="secondary" loading={isSubmitting} disabled={!isDirty}>
              Lưu thay đổi
            </Button>
          </div>
        </form>
      </CardBody>
    </Card>
  );
}

function PasswordCard({ email }: { email: string }) {
  const { login } = useAuth();
  const toast = useToast();
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<PasswordForm>({
    resolver: zodResolver(passwordFormSchema),
    defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' },
  });

  const onSubmit = handleSubmit(async ({ currentPassword, newPassword }) => {
    setFormError(null);
    try {
      await authApi.changePassword({ currentPassword, newPassword });
    } catch (error) {
      if (error instanceof ApiError && error.errorCode === 'WRONG_PASSWORD') {
        setError('currentPassword', { type: 'server', message: error.message });
      } else {
        setFormError(applyApiErrors(error, setError, ['currentPassword', 'newPassword']));
      }
      return;
    }
    // Backend thu hồi mọi phiên sau khi đổi mật khẩu, kể cả phiên này: đăng nhập lại bằng mật khẩu mới để không bị đá ra.
    try {
      await login({ email, password: newPassword });
    } catch {
      // Đăng nhập lại thất bại thì phiên sẽ hết khi access token hết hạn; người dùng đăng nhập lại bằng mật khẩu mới.
    }
    reset();
    toast.success('Đã đổi mật khẩu. Các thiết bị khác đã bị đăng xuất.');
  });

  return (
    <Card>
      <CardHeader title="Đổi mật khẩu" description="Sau khi đổi, mọi thiết bị khác sẽ bị đăng xuất." />
      <CardBody>
        <form onSubmit={onSubmit} noValidate className="space-y-4">
          <FormAlert message={formError} />
          <Field label="Mật khẩu hiện tại" required error={errors.currentPassword?.message}>
            {(props) => <Input {...props} type="password" autoComplete="current-password" {...register('currentPassword')} />}
          </Field>
          <Field label="Mật khẩu mới" required error={errors.newPassword?.message} hint="Tối thiểu 8 ký tự.">
            {(props) => <Input {...props} type="password" autoComplete="new-password" {...register('newPassword')} />}
          </Field>
          <Field label="Nhập lại mật khẩu mới" required error={errors.confirmPassword?.message}>
            {(props) => <Input {...props} type="password" autoComplete="new-password" {...register('confirmPassword')} />}
          </Field>
          <div className="flex justify-end">
            <Button type="submit" variant="secondary" loading={isSubmitting}>
              Đổi mật khẩu
            </Button>
          </div>
        </form>
      </CardBody>
    </Card>
  );
}
