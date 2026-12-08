import { cn } from '@/lib/cn';

/** Logo chữ: khối lưới navy/amber + "Webie Tower". tone="light" dùng trên nền navy. */
export function Logo({ tone = 'dark', className }: { tone?: 'dark' | 'light'; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-2 whitespace-nowrap font-display text-lg font-semibold', tone === 'light' ? 'text-white' : 'text-navy', className)}>
      <svg viewBox="0 0 28 28" className="size-7" aria-hidden="true">
        <rect width="28" height="28" rx="6" fill={tone === 'light' ? '#ffffff' : '#1e3a5f'} fillOpacity={tone === 'light' ? 0.12 : 1} />
        <rect x="7" y="6" width="6" height="16" rx="1" fill="#f59e0b" />
        <rect x="15" y="10" width="6" height="12" rx="1" fill={tone === 'light' ? '#ffffff' : '#fafaf7'} />
      </svg>
      Webie Tower
    </span>
  );
}
