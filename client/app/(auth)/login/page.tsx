import type { Metadata } from 'next';
import { Suspense } from 'react';
import { FormSkeleton } from '@/components/auth/form-skeleton';
import { RedirectIfAuthenticated } from '@/components/auth/redirect-if-authenticated';
import { LoginFormView } from './login-form';

export const metadata: Metadata = { title: 'Đăng nhập' };

export default function LoginPage() {
  return (
    <>
      <h1 className="text-3xl font-semibold text-navy">Đăng nhập</h1>
      <p className="mt-2 mb-8 text-sm text-muted">Chào mừng trở lại Webie Tower.</p>
      <Suspense fallback={<FormSkeleton fields={2} />}>
        <RedirectIfAuthenticated />
        <LoginFormView />
      </Suspense>
    </>
  );
}
