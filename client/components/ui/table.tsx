import type { HTMLAttributes, ReactNode, TdHTMLAttributes, ThHTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

export function Table({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div className={cn('overflow-x-auto rounded-card bg-white shadow-card ring-1 ring-ink/[0.04]', className)}>
      <table className="w-full border-collapse text-left text-sm">{children}</table>
    </div>
  );
}

export function THead({ children }: { children: ReactNode }) {
  return <thead className="border-b border-navy-100 bg-navy-50 text-xs font-semibold text-navy">{children}</thead>;
}

export function TBody({ children }: { children: ReactNode }) {
  return <tbody className="divide-y divide-line">{children}</tbody>;
}

export function TR({ className, ...props }: HTMLAttributes<HTMLTableRowElement>) {
  return <tr className={cn('transition-colors hover:bg-warm-white', className)} {...props} />;
}

export function TH({ className, ...props }: ThHTMLAttributes<HTMLTableCellElement>) {
  return <th scope="col" className={cn('whitespace-nowrap px-4 py-3 font-semibold first:pl-5 last:pr-5 sm:first:pl-6 sm:last:pr-6', className)} {...props} />;
}

export function TD({ className, ...props }: TdHTMLAttributes<HTMLTableCellElement>) {
  return <td className={cn('px-4 py-3.5 align-middle first:pl-5 last:pr-5 sm:first:pl-6 sm:last:pr-6', className)} {...props} />;
}

/** Phân trang theo dạng { page, limit, total } mà backend trả về. */
export function Pagination({
  page,
  limit,
  total,
  onPageChange,
}: {
  page: number;
  limit: number;
  total: number;
  onPageChange: (page: number) => void;
}) {
  const pages = Math.max(1, Math.ceil(total / limit));
  const from = total === 0 ? 0 : (page - 1) * limit + 1;
  const to = Math.min(page * limit, total);
  const navButton =
    'h-9 rounded-lg bg-white px-3.5 text-sm font-medium text-navy shadow-card ring-1 ring-line hover:bg-navy-50 disabled:pointer-events-none disabled:opacity-40';

  return (
    <nav aria-label="Phân trang" className="flex flex-wrap items-center justify-between gap-3 px-1 py-3 text-sm text-muted">
      <span>
        {from}–{to} / {total}
      </span>
      <div className="flex items-center gap-2">
        <button type="button" className={navButton} disabled={page <= 1} onClick={() => onPageChange(page - 1)}>
          Trước
        </button>
        <span className="tabular-nums text-ink">
          Trang {page}/{pages}
        </span>
        <button type="button" className={navButton} disabled={page >= pages} onClick={() => onPageChange(page + 1)}>
          Sau
        </button>
      </div>
    </nav>
  );
}
