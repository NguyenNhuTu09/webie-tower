'use client';

import Link from 'next/link';
import { buttonClass } from '@/components/ui';
import { homePathFor } from '@/lib/auth/roles';
import { useAuth } from './auth-provider';

/** Nút góc phải trang công khai: chưa đăng nhập thì Đăng nhập / Đăng ký, đã đăng nhập thì vào trang của mình. */
export function AuthNav({ tone = 'dark' }: { tone?: 'dark' | 'light' }) {
  const { status, user } = useAuth();
  const ghost = tone === 'light' ? 'text-white hover:bg-white/10' : '';

  if (status === 'loading') return <div className="h-10 w-40" aria-hidden="true" />;

  if (status === 'authenticated' && user) {
    return (
      <Link href={homePathFor(user.role)} className={buttonClass({ size: 'md' })}>
        {user.role === 'USER' ? 'Booking của tôi' : 'Vào trang quản lý'}
      </Link>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <Link href="/login" className={buttonClass({ variant: 'ghost', className: ghost })}>
        Đăng nhập
      </Link>
      <Link href="/register" className={buttonClass()}>
        Đăng ký
      </Link>
    </div>
  );
}
