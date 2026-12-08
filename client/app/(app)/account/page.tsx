import type { Metadata } from 'next';
import { PageHeader } from '@/components/ui';
import { AccountForms } from './account-forms';

export const metadata: Metadata = { title: 'Tài khoản' };

export default function AccountPage() {
  return (
    <>
      <PageHeader title="Tài khoản" description="Thông tin liên hệ và mật khẩu đăng nhập." />
      <AccountForms />
    </>
  );
}
