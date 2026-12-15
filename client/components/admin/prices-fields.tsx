'use client';

import { Field, Input } from '@/components/ui';
import type { Prices } from '@/lib/api';
import { formatVnd } from '@/lib/format';

const LEVELS: Array<{ key: keyof Prices; label: string }> = [
  { key: 'hour', label: 'Theo giờ' },
  { key: 'day', label: 'Theo ngày' },
  { key: 'week', label: 'Theo tuần' },
  { key: 'month', label: 'Theo tháng' },
  { key: 'year', label: 'Theo năm' },
];

/** Năm ô giá VND. Để trống = không bán theo kỳ đó (null). */
export function PricesFields({
  value,
  onChange,
  disabled,
  idPrefix,
}: {
  value: Prices;
  onChange: (next: Prices) => void;
  disabled?: boolean;
  /** Phân biệt nhãn khi có nhiều bảng giá trên một trang */
  idPrefix?: string;
}) {
  return (
    <div className="grid grid-cols-2 gap-3">
      {LEVELS.map(({ key, label }) => {
        const amount = value[key];
        return (
          <Field
            key={key}
            className={key === 'hour' ? 'col-span-2' : undefined}
            label={idPrefix ? `${idPrefix} ${label.toLowerCase()}` : label}
            hint={amount ? formatVnd(amount) : 'Không bán'}
          >
            {(props) => (
              <Input
                {...props}
                type="number"
                inputMode="numeric"
                min={1}
                step={1000}
                placeholder="Không bán"
                disabled={disabled}
                value={amount ?? ''}
                onChange={(event) => {
                  const raw = event.target.value;
                  const n = Number(raw);
                  onChange({ ...value, [key]: raw === '' || !Number.isFinite(n) || n <= 0 ? null : Math.round(n) });
                }}
              />
            )}
          </Field>
        );
      })}
    </div>
  );
}
