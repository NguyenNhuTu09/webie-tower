'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useAuth } from '@/components/auth/auth-provider';
import { FormAlert } from '@/components/auth/form-alert';
import { Button, Field, Input } from '@/components/ui';
import { homePathFor, safeNextPath } from '@/lib/auth/roles';
import { registerFormSchema, type RegisterForm } from '@/lib/auth/schemas';
import { applyApiErrors } from '@/lib/form-errors';

export function RegisterFormView() {
  const { register: registerAccount } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = safeNextPath(searchParams.get('next'));
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<RegisterForm>({
    resolver: zodResolver(registerFormSchema),
    defaultValues: { fullName: '', email: '', phone: '', password: '', confirmPassword: '' },
  });

  const onSubmit = handleSubmit(async ({ fullName, email, phone, password }) => {
    setFormError(null);
    try {
      const user = await registerAccount({ fullName, email, password, phone: phone || undefined });
      router.replace(next ?? homePathFor(user.role));
    } catch (error) {
      setFormError(applyApiErrors(error, setError, ['fullName', 'email', 'phone', 'password']));
    }
  });

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      <FormAlert message={formError} />
      <Field label="Họ tên" required error={errors.fullName?.message}>
        {(props) => <Input {...props} autoComplete="name" autoFocus {...register('fullName')} />}
      </Field>
      <Field label="Email" required error={errors.email?.message}>
        {(props) => <Input {...props} type="email" autoComplete="email" {...register('email')} />}
      </Field>
      <Field label="Số điện thoại" error={errors.phone?.message} hint="Không bắt buộc. Dạng 0912345678 hoặc +84912345678.">
        {(props) => <Input {...props} type="tel" autoComplete="tel" {...register('phone')} />}
      </Field>
      <Field label="Mật khẩu" required error={errors.password?.message} hint="Tối thiểu 8 ký tự.">
        {(props) => <Input {...props} type="password" autoComplete="new-password" {...register('password')} />}
      </Field>
      <Field label="Nhập lại mật khẩu" required error={errors.confirmPassword?.message}>
        {(props) => <Input {...props} type="password" autoComplete="new-password" {...register('confirmPassword')} />}
      </Field>
      <Button type="submit" size="lg" loading={isSubmitting} className="w-full">
        Tạo tài khoản
      </Button>
      <p className="text-center text-sm text-muted">
        Đã có tài khoản?{' '}
        <Link href={next ? `/login?next=${encodeURIComponent(next)}` : '/login'} className="font-semibold text-teal hover:underline">
          Đăng nhập
        </Link>
      </p>
    </form>
  );
}
