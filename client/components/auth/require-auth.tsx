'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, type ReactNode } from 'react';
import { Button, buttonClass, Spinner } from '@/components/ui';
import { Logo } from '@/components/logo';
import type { UserRole } from '@/lib/api';
import { homePathFor } from '@/lib/auth/roles';
import { useAuth } from './auth-provider';

/**
 * Chỉ hiện nội dung khi đã đăng nhập (và đúng vai trò nếu có `roles`).
 * Chưa đăng nhập: chuyển tới /login?next=<trang hiện tại>. Sai vai trò: báo không có quyền.
 * Đây chỉ là lớp giao diện; quyền thật do backend kiểm tra ở từng API.
 */
export function RequireAuth({
  roles,
  children,
}: {
  roles?: UserRole[];
  children: ReactNode;
}) {
  const { status, user, retry } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (status === 'anonymous') {
      router.replace(`/login?next=${encodeURIComponent(pathname)}`);
    }
  }, [status, pathname, router]);

  if (status === 'error') {
    return (
      <FullPage>
        <p className="text-sm text-muted">Không tải được thông tin tài khoản.</p>
        <Button variant="secondary" onClick={retry}>
          Thử lại
        </Button>
      </FullPage>
    );
  }

  if (status !== 'authenticated' || !user) {
    return (
      <FullPage>
        <Spinner className="size-6 text-navy" />
        <span className="sr-only">Đang tải…</span>
      </FullPage>
    );
  }

  if (roles && !roles.includes(user.role)) {
    return (
      <FullPage>
        <h1 className="text-xl font-semibold text-navy">Bạn không có quyền xem trang này</h1>
        <p className="max-w-sm text-sm text-muted">Trang này dành cho vai trò khác. Quay về trang của bạn để tiếp tục.</p>
        <Link href={homePathFor(user.role)} className={buttonClass()}>
          Về trang của tôi
        </Link>
      </FullPage>
    );
  }

  return <>{children}</>;
}

function FullPage({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 py-24 text-center">
      <Logo />
      {children}
    </div>
  );
}
