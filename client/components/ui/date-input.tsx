'use client';

import { useRef, useState } from 'react';
import { IconCalendar } from '@/components/icons';
import { cn } from '@/lib/cn';
import { CONTROL } from './field';

export interface DateInputProps {
  id?: string;
  /** Ngày dạng YYYY-MM-DD, '' khi chưa chọn */
  value: string;
  /** Gọi khi người dùng nhập xong một ngày hợp lệ (YYYY-MM-DD) */
  onValueChange: (value: string) => void;
  min?: string;
  max?: string;
  disabled?: boolean;
  className?: string;
  'aria-invalid'?: true;
  'aria-describedby'?: string;
}

/** "2026-12-15" -> "15/12/2026" */
export function isoToVn(iso: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  return match ? `${match[3]}/${match[2]}/${match[1]}` : '';
}

/** "15/12/2026", "15-12-2026", "15.12.2026" -> "2026-12-15"; ngày không có thật -> null */
export function vnToIso(text: string): string | null {
  const match = /^\s*(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})\s*$/.exec(text);
  if (!match) return null;
  const [d, m, y] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const date = new Date(Date.UTC(y, m - 1, d));
  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== m - 1 || date.getUTCDate() !== d) return null;
  return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

/**
 * Ô ngày luôn hiển thị kiểu Việt Nam (dd/mm/yyyy), không phụ thuộc ngôn ngữ trình duyệt.
 * Gõ tay được; nút lịch mở bộ chọn ngày của trình duyệt.
 */
export function DateInput({ id, value, onValueChange, min, max, disabled, className, ...aria }: DateInputProps) {
  const pickerRef = useRef<HTMLInputElement>(null);
  const [draft, setDraft] = useState<string | null>(null);
  const [invalid, setInvalid] = useState(false);

  function commit(text: string) {
    const iso = vnToIso(text);
    const inRange = iso !== null && (!min || iso >= min) && (!max || iso <= max);
    setInvalid(!inRange && text.trim() !== '');
    if (inRange) {
      setDraft(null);
      if (iso !== value) onValueChange(iso);
    }
  }

  function openPicker() {
    const picker = pickerRef.current;
    if (!picker) return;
    try {
      picker.showPicker();
    } catch {
      picker.focus();
    }
  }

  return (
    <div className={cn('relative', className)}>
      <input
        id={id}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        placeholder="dd/mm/yyyy"
        disabled={disabled}
        value={draft ?? isoToVn(value)}
        onChange={(event) => {
          setDraft(event.target.value);
          if (vnToIso(event.target.value)) commit(event.target.value);
        }}
        onBlur={(event) => {
          commit(event.target.value);
          setDraft(null);
        }}
        aria-invalid={aria['aria-invalid'] ?? (invalid ? true : undefined)}
        aria-describedby={aria['aria-describedby']}
        className={cn(CONTROL, 'h-10 pr-10 tabular-nums')}
      />
      <button
        type="button"
        onClick={openPicker}
        disabled={disabled}
        className="absolute inset-y-0 right-0 flex w-10 items-center justify-center rounded-r-lg text-muted hover:text-navy disabled:opacity-50"
        aria-label="Mở lịch chọn ngày"
      >
        <IconCalendar />
      </button>
      <input
        ref={pickerRef}
        type="date"
        tabIndex={-1}
        aria-hidden="true"
        min={min}
        max={max}
        value={value}
        onChange={(event) => {
          if (event.target.value) {
            setDraft(null);
            setInvalid(false);
            onValueChange(event.target.value);
          }
        }}
        className="pointer-events-none absolute right-0 bottom-0 size-0 opacity-0"
      />
    </div>
  );
}
