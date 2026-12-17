'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { cn } from '@/lib/cn';
import { WEBIE } from '@/lib/webie';

const SIDE = 'flex w-16 flex-col items-center justify-center gap-0.5 rounded-control text-xs font-medium text-white ring-1 ring-white/15 hover:bg-white/10';

/**
 * Thanh cố định ở đáy màn hình điện thoại: Gọi, Zalo, Đặt chỗ ngay.
 * Ẩn khi footer hiện ra để không che nội dung footer.
 */
export function CallBar({ bookHref = '/buildings' }: { bookHref?: string }) {
  const [footerVisible, setFooterVisible] = useState(false);

  useEffect(() => {
    const footer = document.querySelector('footer');
    if (!footer) return;
    const observer = new IntersectionObserver(([entry]) => setFooterVisible(entry.isIntersecting));
    observer.observe(footer);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      inert={footerVisible}
      className={cn(
        'fixed inset-x-0 bottom-0 z-20 border-t border-white/10 bg-ink/95 px-3 py-3 backdrop-blur transition-transform duration-300 motion-reduce:transition-none md:hidden',
        footerVisible ? 'translate-y-full' : 'translate-y-0',
      )}
    >
      <div className="flex h-14 gap-2">
        <a href={`tel:${WEBIE.hotline.tel}`} className={SIDE} aria-label={`Gọi ${WEBIE.hotline.display}`}>
          <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2" />
          </svg>
          Gọi
        </a>
        <a href={WEBIE.zalo} target="_blank" rel="noreferrer" className={SIDE}>
          <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <path d="M21 11.5a8.4 8.4 0 0 1-12.3 7.4L3 21l2.1-5.6A8.4 8.4 0 1 1 21 11.5z" />
          </svg>
          Zalo
        </a>
        <Link href={bookHref} className="flex flex-1 items-center justify-center rounded-control bg-amber font-semibold text-ink hover:bg-amber-hover">
          Đặt chỗ ngay
        </Link>
      </div>
    </div>
  );
}
