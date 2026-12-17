'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/cn';

export interface NavItem {
  href: string;
  label: string;
}

/** Mục menu có đang ứng với trang hiện tại không: trùng đường dẫn hoặc là trang con (/buildings/2…). Phòng (/rooms/…) thuộc mục Tòa nhà. */
export function isActiveNav(pathname: string, href: string): boolean {
  if (pathname === href || pathname.startsWith(`${href}/`)) return true;
  return href === '/buildings' && pathname.startsWith('/rooms/');
}

const DESKTOP =
  'relative rounded-md px-2.5 py-2 text-[0.9375rem] font-medium whitespace-nowrap transition-colors after:absolute after:inset-x-2.5 after:-bottom-[0.85rem] after:h-0.5 after:rounded-full after:transition-colors';

/** Menu chính trên desktop: mục của trang đang mở sáng chữ và có gạch amber bên dưới. */
export function DesktopNav({ items }: { items: NavItem[] }) {
  const pathname = usePathname();
  return <NavLinks items={items} pathname={pathname} />;
}

/** Bản không biết trang hiện tại (dùng làm fallback khi đang tải). */
export function NavLinks({ items, pathname }: { items: NavItem[]; pathname: string | null }) {
  return (
    <>
      {items.map((item) => {
        const active = pathname !== null && isActiveNav(pathname, item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? 'page' : undefined}
            className={cn(DESKTOP, active ? 'text-white after:bg-amber' : 'text-white/70 after:bg-transparent hover:bg-white/10 hover:text-white')}
          >
            {item.label}
          </Link>
        );
      })}
    </>
  );
}
