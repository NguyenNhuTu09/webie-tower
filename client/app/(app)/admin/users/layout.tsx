import { RequireAuth } from '@/components/auth/require-auth';

/** Quản lý người dùng chỉ dành cho Admin. */
export default function AdminUsersLayout({ children }: LayoutProps<'/admin/users'>) {
  return <RequireAuth roles={['ADMIN']}>{children}</RequireAuth>;
}
