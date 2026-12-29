import type { ReactNode } from 'react';

/**
 * Tiêu đề trang trong khu quản lý / tài khoản; `count` hiện thành ô số cạnh tiêu đề.
 * Dải navy đêm tràn hết bề ngang vùng nội dung, nối liền thanh trên cùng: lề âm phải khớp padding của <main> trong AppShell.
 */
export function PageHeader({ title, description, actions, count }: { title: ReactNode; description?: ReactNode; actions?: ReactNode; count?: number }) {
  return (
    <div className="theme-night navy-glow -mx-4 -mt-6 mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-line px-4 pt-3 pb-6 sm:-mx-6 sm:px-6 lg:-mx-8 lg:-mt-8 lg:mb-8 lg:px-8 lg:pt-2 lg:pb-8">
      <div className="min-w-0">
        <h1 className="flex items-center gap-3 text-2xl font-semibold text-navy sm:text-3xl">
          {title}
          {count !== undefined && (
            <span className="inline-flex min-w-7 items-center justify-center rounded-lg bg-amber px-2 py-1 font-sans text-sm font-semibold leading-none text-ink tabular-nums">
              {count}
            </span>
          )}
        </h1>
        {description && <p className="mt-1 text-sm text-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}
