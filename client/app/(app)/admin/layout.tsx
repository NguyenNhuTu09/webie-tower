import { RequireAuth } from '@/components/auth/require-auth';

/** Khu quản lý cho Admin và Manager. Manager chỉ thấy tòa mình quản lý (backend đã lọc). */
export default function AdminLayout({ children }: LayoutProps<'/admin'>) {
  return <RequireAuth roles={['ADMIN', 'MANAGER']}>{children}</RequireAuth>;
}
