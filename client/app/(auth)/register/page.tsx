import type { Metadata } from 'next';
import { Suspense } from 'react';
import { FormSkeleton } from '@/components/auth/form-skeleton';
import { RedirectIfAuthenticated } from '@/components/auth/redirect-if-authenticated';
import { RegisterFormView } from './register-form';

export const metadata: Metadata = { title: 'Đăng ký' };

export default function RegisterPage() {
  return (
    <>
      <h1 className="text-3xl font-semibold text-navy">Tạo tài khoản</h1>
      <p className="mt-2 mb-8 text-sm text-muted">Đăng ký để đặt ghế hoặc thuê nguyên phòng.</p>
      <Suspense fallback={<FormSkeleton fields={5} />}>
        <RedirectIfAuthenticated />
        <RegisterFormView />
      </Suspense>
    </>
  );
}
