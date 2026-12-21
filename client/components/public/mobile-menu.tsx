'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { FooterAuthLinks } from '@/components/auth/auth-nav';
import { IconMenu } from '@/components/icons';
import { cn } from '@/lib/cn';
import { isActiveNav } from './public-nav';

const ITEM = 'block rounded-md px-3 py-2 text-sm font-medium text-navy hover:bg-navy-50';

/** Menu trên điện thoại: đóng khi bấm một mục hoặc bấm ra ngoài. */
export function MobileMenuWithPath({ items }: { items: { href: string; label: string }[] }) {
  return <MobileMenu items={items} pathname={usePathname()} />;
}

export function MobileMenu({ items, pathname }: { items: { href: string; label: string }[]; pathname: string | null }) {
  const ref = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    const close = (event: MouseEvent) => {
      if (ref.current?.open && !ref.current.contains(event.target as Node)) ref.current.open = false;
    };
    document.addEventListener('click', close);
    return () => document.removeEventListener('click', close);
  }, []);

  return (
    <details ref={ref} className="relative xl:hidden">
      <summary
        aria-label="Mở menu"
        className="flex size-10 cursor-pointer list-none items-center justify-center rounded-lg text-navy hover:bg-navy-50 hero-dark:text-white hero-dark:hover:bg-white/10 [&::-webkit-details-marker]:hidden"
      >
        <IconMenu />
      </summary>
      <nav
        aria-label="Menu chính"
        className="absolute right-0 mt-2 w-52 rounded-card bg-white shadow-card ring-1 ring-ink/[0.04] p-2"
        onClick={(event) => {
          if ((event.target as HTMLElement).closest('a') && ref.current) ref.current.open = false;
        }}
      >
        {items.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            aria-current={pathname && isActiveNav(pathname, item.href) ? 'page' : undefined}
            className={cn(ITEM, pathname && isActiveNav(pathname, item.href) && 'bg-navy-50 shadow-[inset_3px_0_0_var(--color-amber)]')}
          >
            {item.label}
          </Link>
        ))}
        {/* Trên điện thoại header không đủ chỗ cho Đăng nhập / Đăng ký nên đặt ở đây */}
        <div className="mt-1 flex flex-col border-t border-line pt-1 sm:hidden">
          <FooterAuthLinks linkClassName={ITEM} />
        </div>
      </nav>
    </details>
  );
}
