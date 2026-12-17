'use client';

import Link from 'next/link';
import { buttonClass } from '@/components/ui';
import { homePathFor } from '@/lib/auth/roles';
import { useAuth } from './auth-provider';
import { UserChip } from './user-chip';

/** Góc phải trang công khai: chưa đăng nhập thì Đăng nhập / Đăng ký, đã đăng nhập thì lối vào trang của mình + tài khoản. */
export function AuthNav({ tone = 'dark' }: { tone?: 'dark' | 'light' }) {
  const { status, user } = useAuth();
  const ghost = tone === 'light' ? 'text-white hover:bg-white/10' : 'hero-dark:text-white hero-dark:hover:bg-white/10';

  if (status === 'loading') return <div className="h-10 w-40" aria-hidden="true" />;

  if (status === 'authenticated' && user) {
    return (
      <div className="flex items-center gap-2">
        <Link href={homePathFor(user.role)} className={buttonClass({ variant: 'ghost', className: ghost })}>
          {user.role === 'USER' ? 'Booking của tôi' : 'Trang quản lý'}
        </Link>
        <UserChip name={user.fullName} />
      </div>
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

/** Link ở footer (và menu điện thoại), theo trạng thái đăng nhập giống AuthNav. */
export function FooterAuthLinks({ linkClassName = 'hover:text-white' }: { linkClassName?: string }) {
  const { status, user } = useAuth();
  const link = linkClassName;
  if (status === 'loading') return null;
  if (status === 'authenticated' && user) {
    return (
      <>
        <Link href={homePathFor(user.role)} className={link}>
          {user.role === 'USER' ? 'Booking của tôi' : 'Trang quản lý'}
        </Link>
        <Link href="/account" className={link}>
          Tài khoản
        </Link>
      </>
    );
  }
  return (
    <>
      <Link href="/login" className={link}>
        Đăng nhập
      </Link>
      <Link href="/register" className={link}>
        Đăng ký
      </Link>
    </>
  );
}
