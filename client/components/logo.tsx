/* eslint-disable @next/next/no-img-element -- logo là SVG tĩnh trong public/brand, không cần tối ưu ảnh */
import { cn } from '@/lib/cn';

/**
 * Logo Webie Tower bản ngang: con ong của Webie + chữ "Webie" + "TOWER" (phương án A, 2026-12-17).
 * tone="dark" cho nền sáng (navy + hổ phách), tone="light" cho nền tối (vàng Webie).
 * File gốc ở public/brand/ (có cả bản xếp dọc logo-stacked-*.svg).
 */
export function Logo({ tone = 'dark', size = 'md', className }: { tone?: 'dark' | 'light'; size?: 'md' | 'lg'; className?: string }) {
  return (
    <span className={cn('inline-flex shrink-0 items-center', className)}>
      <img
        src={`/brand/logo-horizontal-${tone === 'light' ? 'gold' : 'navy'}.svg`}
        alt="Webie Tower"
        width={632}
        height={242}
        className={cn('block w-auto', size === 'lg' ? 'h-12' : 'h-10')}
      />
    </span>
  );
}
