'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect } from 'react';
import { homePathFor, safeNextPath } from '@/lib/auth/roles';
import { useAuth } from './auth-provider';

/** Đã đăng nhập mà vào /login hay /register thì chuyển đi: về ?next= nếu có, không thì về trang theo vai trò. */
export function RedirectIfAuthenticated() {
  const { status, user } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = safeNextPath(searchParams.get('next'));

  useEffect(() => {
    if (status === 'authenticated' && user) router.replace(next ?? homePathFor(user.role));
  }, [status, user, next, router]);

  return null;
}
