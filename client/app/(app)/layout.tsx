import { RequireAuth } from '@/components/auth/require-auth';
import { RoleShell } from '@/components/layout/role-shell';

/** Khu cần đăng nhập: tài khoản, booking của tôi, khu quản lý. Menu đổi theo vai trò. */
export default function AppAreaLayout({ children }: LayoutProps<'/'>) {
  return (
    <RequireAuth>
      <RoleShell>{children}</RoleShell>
    </RequireAuth>
  );
}
