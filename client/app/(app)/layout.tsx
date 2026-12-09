import type { Metadata } from 'next';
import { Suspense } from 'react';
import { RequireAuth } from '@/components/auth/require-auth';
import { RoleShell } from '@/components/layout/role-shell';
import { Spinner } from '@/components/ui';

/** Trang cần đăng nhập: không cho máy tìm kiếm lập chỉ mục. */
export const metadata: Metadata = { robots: { index: false, follow: false } };

/**
 * Khu cần đăng nhập: tài khoản, booking của tôi, khu quản lý. Menu đổi theo vai trò.
 * Suspense cần thiết vì RequireAuth/RoleShell đọc URL (usePathname), chỉ có lúc chạy
 * với các route động như /my/bookings/[id].
 */
export default function AppAreaLayout({ children }: LayoutProps<'/'>) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-dvh items-center justify-center">
          <Spinner className="size-6 text-navy" />
        </div>
      }
    >
      <RequireAuth>
        <RoleShell>{children}</RoleShell>
      </RequireAuth>
    </Suspense>
  );
}
