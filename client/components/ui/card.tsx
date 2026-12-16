import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/cn';

/** Thẻ trắng bo 16px, bóng mềm, viền mờ. className có lớp bg-* / ring-* thì thay nền / viền mặc định (cn không tự gộp lớp trùng). */
export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  const custom = ` ${className ?? ''}`;
  return (
    <div
      className={cn('rounded-card shadow-card ring-1', !/ bg-/.test(custom) && 'bg-white', !/ ring-(?!1\b)/.test(custom) && 'ring-ink/[0.04]', className)}
      {...props}
    />
  );
}

export function CardHeader({
  title,
  description,
  actions,
  className,
}: {
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('mx-5 flex flex-wrap items-start justify-between gap-3 border-b border-line pt-5 pb-4 sm:mx-6', className)}>
      <div className="min-w-0">
        <h3 className="text-lg font-semibold text-navy">{title}</h3>
        {description && <p className="mt-0.5 text-sm text-muted">{description}</p>}
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  );
}

export function CardBody({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('px-5 py-5 sm:px-6', className)} {...props} />;
}

const STAT_TONE = {
  default: 'bg-white ring-ink/[0.04]',
  highlight: 'bg-navy text-white ring-navy',
  warning: 'bg-amber-50 ring-amber/40',
} as const;

/**
 * Thẻ số liệu cho dashboard: số lớn ở trên, nhãn bên dưới.
 * `highlight`: một thẻ quan trọng nhất trong hàng, nền navy chữ trắng; `warning`: việc cần xử lý, nền amber nhạt.
 */
export function StatCard({
  label,
  value,
  hint,
  tone = 'default',
  className,
}: {
  label: ReactNode;
  value: ReactNode;
  hint?: ReactNode;
  tone?: keyof typeof STAT_TONE;
  className?: string;
}) {
  const highlight = tone === 'highlight';
  return (
    <div className={cn('rounded-card px-5 py-5 shadow-card ring-1 sm:px-6', STAT_TONE[tone], className)}>
      <p className={cn('font-display text-2xl font-semibold sm:text-[1.75rem]', highlight ? 'text-white' : 'text-navy')}>{value}</p>
      <p className={cn('mt-1.5 text-sm font-medium', highlight ? 'text-white/85' : 'text-ink')}>{label}</p>
      {hint && <div className={cn('mt-1 text-xs', highlight ? 'text-white/70' : 'text-muted')}>{hint}</div>}
    </div>
  );
}

/** Ô mã vuông nhỏ (số tầng, mã booking, mã ghế), như ô "A4" / "B2" ở đầu thẻ đơn. */
export function CodeTile({
  children,
  tone = 'navy',
  size = 'md',
  className,
}: {
  children: ReactNode;
  tone?: 'navy' | 'amber' | 'teal' | 'muted' | 'solid';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}) {
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-tile font-semibold tabular-nums',
        { sm: 'size-8 text-xs', md: 'size-10 text-sm', lg: 'size-12 text-base' }[size],
        {
          navy: 'bg-navy-50 text-navy',
          amber: 'bg-amber-100 text-amber-deep',
          teal: 'bg-teal-50 text-teal',
          muted: 'bg-subtle text-muted',
          solid: 'bg-navy text-white',
        }[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

/** Số đếm nhỏ cạnh nhãn (tab, tiêu đề mục), như "Tất cả 45". */
export function CountBadge({ value, active = false, className }: { value: ReactNode; active?: boolean; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex min-w-6 items-center justify-center rounded-md px-1.5 py-0.5 text-xs font-semibold tabular-nums',
        active ? 'bg-white/15 text-white' : 'bg-subtle text-muted',
        className,
      )}
    >
      {value}
    </span>
  );
}
