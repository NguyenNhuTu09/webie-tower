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
import { loginFormSchema, type LoginForm } from '@/lib/auth/schemas';
import { applyApiErrors } from '@/lib/form-errors';

export function LoginFormView() {
  const { login } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = safeNextPath(searchParams.get('next'));
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<LoginForm>({ resolver: zodResolver(loginFormSchema), defaultValues: { email: '', password: '' } });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      const user = await login(values);
      router.replace(next ?? homePathFor(user.role));
    } catch (error) {
      setFormError(applyApiErrors(error, setError, ['email', 'password']));
    }
  });

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      <FormAlert message={formError} />
      <Field label="Email" error={errors.email?.message}>
        {(props) => <Input {...props} type="email" autoComplete="email" autoFocus {...register('email')} />}
      </Field>
      <Field label="Mật khẩu" error={errors.password?.message}>
        {(props) => <Input {...props} type="password" autoComplete="current-password" {...register('password')} />}
      </Field>
      <Button type="submit" size="lg" loading={isSubmitting} className="w-full">
        Đăng nhập
      </Button>
      <p className="text-center text-sm text-muted">
        Chưa có tài khoản?{' '}
        <Link href={next ? `/register?next=${encodeURIComponent(next)}` : '/register'} className="font-semibold text-teal hover:underline">
          Đăng ký
        </Link>
      </p>
    </form>
  );
}
