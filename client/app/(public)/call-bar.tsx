'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { buttonClass } from '@/components/ui';
import { cn } from '@/lib/cn';
import { WEBIE } from '@/lib/webie';

/**
 * Thanh cố định ở đáy màn hình điện thoại: gọi Webie hoặc đi xem chỗ trống.
 * Chỉ hiện sau khi cuộn qua hero, và ẩn khi footer hiện ra để không che nội dung footer.
 */
export function CallBar() {
  const [pastHero, setPastHero] = useState(false);
  const [footerVisible, setFooterVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => setPastHero(window.scrollY > window.innerHeight * 0.8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    const footer = document.querySelector('footer');
    const observer = footer ? new IntersectionObserver(([entry]) => setFooterVisible(entry.isIntersecting)) : null;
    if (footer) observer?.observe(footer);
    return () => {
      window.removeEventListener('scroll', onScroll);
      observer?.disconnect();
    };
  }, []);

  const shown = pastHero && !footerVisible;
  return (
    <div
      inert={!shown}
      className={cn(
        'fixed inset-x-0 bottom-0 z-20 border-t border-line bg-warm-white/95 px-4 py-3 backdrop-blur transition-transform duration-300 motion-reduce:transition-none md:hidden',
        shown ? 'translate-y-0' : 'translate-y-full',
      )}
    >
      <div className="flex gap-3">
        <a href={`tel:${WEBIE.hotline.tel}`} className={cn(buttonClass({ variant: 'outline' }), 'flex-1')}>
          Gọi {WEBIE.hotline.display}
        </a>
        <Link href="/buildings" className={cn(buttonClass(), 'flex-1')}>
          Xem chỗ trống
        </Link>
      </div>
    </div>
  );
}
