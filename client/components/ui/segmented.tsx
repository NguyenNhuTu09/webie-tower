'use client';

import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

export interface SegmentOption<T extends string | number> {
  value: T;
  label: ReactNode;
  /** Dòng phụ nhỏ dưới nhãn */
  hint?: ReactNode;
}

/** Nút gạt nhiều lựa chọn trong khung xám (vd. "7 ngày / 14 ngày", "Một ghế / Nguyên phòng"); lựa chọn đang bật nền navy. */
export function Segmented<T extends string | number>({
  options,
  value,
  onChange,
  label,
  size = 'md',
  className,
}: {
  options: SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
  /** Nhãn cho trình đọc màn hình */
  label: string;
  size?: 'sm' | 'md';
  className?: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className={cn('inline-flex gap-1 rounded-control bg-subtle p-1', className)}>
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={String(option.value)}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => !active && onChange(option.value)}
            className={cn(
              'rounded-[0.5rem] text-left font-medium transition-colors',
              size === 'sm' ? 'px-3 py-1 text-sm' : 'px-3.5 py-1.5 text-sm',
              active ? 'bg-navy text-white shadow-card' : 'text-muted hover:bg-white hover:text-navy',
            )}
          >
            <span className={cn('block', option.hint !== undefined && 'font-semibold')}>{option.label}</span>
            {option.hint !== undefined && <span className={cn('block text-xs font-normal', active ? 'text-white/75' : 'text-muted')}>{option.hint}</span>}
          </button>
        );
      })}
    </div>
  );
}
