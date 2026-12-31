'use client';

import { useRouter } from 'next/navigation';
import { useState, type ReactNode } from 'react';
import { useAuth } from '@/components/auth/auth-provider';
import { IconBuilding, IconCalendar, IconDashboard, IconInvoice, IconLogout, IconUser, IconUsers } from '@/components/icons';
import { UserChip } from '@/components/auth/user-chip';
import type { User } from '@/lib/api';
import { ROLE_LABELS } from '@/lib/status';
import { AppShell, type NavItem } from './app-shell';

function navFor(user: User): NavItem[] {
  if (user.role === 'USER') {
    return [
      { href: '/my/bookings', label: 'Booking của tôi', icon: <IconCalendar /> },
      { href: '/my/invoices', label: 'Hóa đơn', icon: <IconInvoice />, alsoActive: '/invoices' },
      { href: '/buildings', label: 'Tìm chỗ', icon: <IconBuilding /> },
      { href: '/account', label: 'Tài khoản', icon: <IconUser /> },
    ];
  }
  const items: NavItem[] = [
    { href: '/admin', label: 'Tổng quan', icon: <IconDashboard />, exact: true },
    { href: '/admin/buildings', label: 'Tòa nhà', icon: <IconBuilding /> },
    { href: '/admin/bookings', label: 'Booking', icon: <IconCalendar /> },
    // Trang in hóa đơn /invoices/[id] dùng chung với khách nên nằm ngoài /admin
    { href: '/admin/invoices', label: 'Hóa đơn', icon: <IconInvoice />, alsoActive: '/invoices' },
  ];
  if (user.role === 'ADMIN') items.push({ href: '/admin/users', label: 'Người dùng', icon: <IconUsers /> });
  items.push({ href: '/account', label: 'Tài khoản', icon: <IconUser /> });
  return items;
}

/** AppShell với menu theo vai trò của người đang đăng nhập, kèm tên và nút đăng xuất. */
export function RoleShell({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth();
  const router = useRouter();
  const [leaving, setLeaving] = useState(false);

  async function handleLogout() {
    setLeaving(true);
    await logout();
    router.replace('/login');
  }

  if (!user) return null;

  return (
    <AppShell
      nav={navFor(user)}
      topbar={<UserChip name={user.fullName} role={ROLE_LABELS[user.role]} />}
      footer={
        <div className="flex items-center justify-between gap-2 text-sm">
          <div className="min-w-0">
            <p className="truncate font-medium">{user.fullName}</p>
            <p className="truncate text-xs text-muted">{user.email}</p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            disabled={leaving}
            className="rounded-md p-1.5 text-muted hover:bg-navy-50 hover:text-navy disabled:opacity-50"
            aria-label="Đăng xuất"
            title="Đăng xuất"
          >
            <IconLogout />
          </button>
        </div>
      }
    >
      {children}
    </AppShell>
  );
}
