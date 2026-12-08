import { RequireAuth } from '@/components/auth/require-auth';

/** Khu của khách thuê (vai trò User). */
export default function MyLayout({ children }: LayoutProps<'/my'>) {
  return <RequireAuth roles={['USER']}>{children}</RequireAuth>;
}
