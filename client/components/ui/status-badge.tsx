import { cn } from '@/lib/cn';
import type { StatusTone, StatusView } from '@/lib/status';

/** Ký hiệu theo moodboard: ● Trống, ◐ Giữ chỗ, ■ Đã đặt. */
const TONES: Record<StatusTone, { className: string; mark: string }> = {
  available: { className: 'bg-teal-50 text-teal ring-teal-100', mark: '●' },
  held: { className: 'bg-amber-50 text-amber-deep ring-amber-100', mark: '◐' },
  booked: { className: 'bg-navy-50 text-navy ring-navy-100', mark: '■' },
  inactive: { className: 'bg-subtle text-muted ring-line', mark: '○' },
  ended: { className: 'bg-subtle text-muted/80 ring-line', mark: '–' },
  danger: { className: 'bg-danger-50 text-danger ring-danger/20', mark: '!' },
};

export function StatusBadge({ status, className }: { status: StatusView; className?: string }) {
  const tone = TONES[status.tone];
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-2 py-1 text-xs font-semibold leading-none ring-1 ring-inset',
        tone.className,
        className,
      )}
    >
      <span aria-hidden="true" className="text-[0.7em] leading-none">
        {tone.mark}
      </span>
      {status.label}
    </span>
  );
}

/** Badge trung tính (vai trò, loại booking...) */
export function Badge({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <span className={cn('inline-flex items-center rounded-md bg-navy-50 px-2 py-1 text-xs font-medium leading-none text-navy', className)}>
      {children}
    </span>
  );
}
