'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState, type ReactNode } from 'react';
import { IconClose, IconMenu } from '@/components/icons';
import { Logo } from '@/components/logo';
import { cn } from '@/lib/cn';

export interface NavItem {
  href: string;
  label: string;
  icon?: ReactNode;
  /** Chỉ sáng khi đúng đường dẫn (cho mục gốc như /admin) */
  exact?: boolean;
  /** Đường dẫn khác cũng làm mục này sáng */
  alsoActive?: string;
}

export interface AppShellProps {
  nav: NavItem[];
  /** Khối dưới cùng sidebar: tên người dùng, nút đăng xuất */
  footer?: ReactNode;
  /** Bên phải thanh trên cùng */
  topbar?: ReactNode;
  children: ReactNode;
}

function isActive(pathname: string, item: NavItem): boolean {
  if (item.exact) return pathname === item.href;
  return [item.href, item.alsoActive].some((base) => base !== undefined && (pathname === base || pathname.startsWith(`${base}/`)));
}

/**
 * Khung cho khu tài khoản và khu quản lý: sidebar cố định trên desktop, ngăn kéo trên điện thoại.
 * Sidebar, thanh trên cùng và dải tiêu đề (PageHeader) nền navy đêm như header trang công khai; phần nội dung nền sáng.
 */
export function AppShell({ nav, footer, topbar, children }: AppShellProps) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const sidebar = (
    <div className="theme-night navy-glow flex h-full flex-col border-r border-line bg-warm-white">
      <div className="flex h-20 items-center justify-between px-6">
        <Link href="/" aria-label="Trang chủ Webie Tower">
          <Logo tone="light" />
        </Link>
        <button type="button" onClick={() => setOpen(false)} className="rounded-md p-1 text-muted hover:bg-navy-50 lg:hidden" aria-label="Đóng menu">
          <IconClose />
        </button>
      </div>
      <nav className="flex-1 space-y-1.5 overflow-y-auto px-4 py-3">
        {nav.map((item) => {
          const active = isActive(pathname, item);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? 'page' : undefined}
              onClick={() => setOpen(false)}
              className={cn(
                'flex items-center gap-3 rounded-control px-3.5 py-3 text-sm font-medium transition-colors',
                active ? 'bg-navy text-white shadow-card [&_svg]:text-amber' : 'text-muted hover:bg-navy-50 hover:text-navy',
              )}
            >
              {item.icon}
              {item.label}
            </Link>
          );
        })}
      </nav>
      {footer && <div className="mx-4 mb-2 border-t border-line px-1 py-4">{footer}</div>}
    </div>
  );

  return (
    <div className="flex min-h-screen flex-1">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 lg:block print:hidden">{sidebar}</aside>

      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-ink/50" onClick={() => setOpen(false)} aria-hidden="true" />
          <aside className="absolute inset-y-0 left-0 w-72 max-w-[85%] shadow-xl">{sidebar}</aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col bg-subtle/60 lg:pl-64 print:bg-white print:pl-0">
        <header className="theme-night sticky top-0 z-20 flex print:hidden h-16 items-center gap-3 px-4 sm:px-6 lg:h-20 lg:px-8">
          <button type="button" onClick={() => setOpen(true)} className="rounded-md p-1.5 text-navy hover:bg-navy-50 lg:hidden" aria-label="Mở menu">
            <IconMenu />
          </button>
          <Link href="/" className="lg:hidden">
            <Logo tone="light" />
          </Link>
          <div className="ml-auto flex items-center gap-3">{topbar}</div>
        </header>
        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8 print:p-0">{children}</main>
      </div>
    </div>
  );
}
