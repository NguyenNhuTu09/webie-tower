import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden="true" className={cn('animate-pulse rounded-md bg-navy-100/60', className)} />;
}

/** Khi danh sách trống hoặc chưa có dữ liệu */
export function EmptyState({
  title,
  description,
  action,
  className,
}: {
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('flex flex-col items-center justify-center gap-2 rounded-card border border-dashed border-navy-200 px-6 py-12 text-center', className)}>
      <div aria-hidden="true" className="architectural-grid mb-2 size-12 rounded-lg bg-navy" />
      <p className="font-display text-base font-semibold text-navy">{title}</p>
      {description && <p className="max-w-sm text-sm text-muted">{description}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

/** Khối báo lỗi khi tải dữ liệu thất bại */
export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-danger/20 bg-danger-50 px-4 py-3 text-sm text-danger">
      <span>{message}</span>
      {onRetry && (
        <button type="button" onClick={onRetry} className="font-semibold underline underline-offset-2">
          Thử lại
        </button>
      )}
    </div>
  );
}
