'use client';

import { useId, type ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { CountBadge } from './card';

export interface TabItem<T extends string> {
  value: T;
  label: ReactNode;
  /** Số mục, hiện thành ô đếm nhỏ cạnh nhãn */
  count?: number;
}

/**
 * Thanh tab dạng viên (pill), có kiểm soát: trang tự giữ tab đang chọn (vd. trong query string).
 * Tab đang chọn nền navy; mỗi tab có thể kèm ô đếm.
 */
export function Tabs<T extends string>({
  items,
  value,
  onChange,
  className,
}: {
  items: TabItem<T>[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
}) {
  const id = useId();
  return (
    <div role="tablist" className={cn('-mx-1 flex gap-2 overflow-x-auto px-1 py-1', className)}>
      {items.map((item) => {
        const selected = item.value === value;
        return (
          <button
            key={item.value}
            id={`${id}-${item.value}`}
            type="button"
            role="tab"
            aria-selected={selected}
            onClick={() => onChange(item.value)}
            className={cn(
              'inline-flex h-10 shrink-0 items-center gap-2 whitespace-nowrap rounded-control px-4 text-sm font-medium transition-colors',
              selected ? 'bg-navy text-white shadow-card' : 'bg-white text-muted ring-1 ring-line hover:text-navy hover:ring-navy-200',
            )}
          >
            {item.label}
            {item.count !== undefined && <CountBadge value={item.count} active={selected} />}
          </button>
        );
      })}
    </div>
  );
}
