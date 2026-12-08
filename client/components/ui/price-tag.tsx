import { cn } from '@/lib/cn';
import { formatVnd, perPeriod, type PeriodUnit } from '@/lib/format';

/** Giá VND, kèm đơn vị kỳ nếu có. null = không bán theo kỳ này. */
export function PriceTag({
  amount,
  unit,
  className,
}: {
  amount: number | null;
  unit?: PeriodUnit;
  className?: string;
}) {
  if (amount === null) return <span className={cn('text-sm text-muted', className)}>Không bán</span>;
  return (
    <span className={cn('font-semibold tabular-nums text-ink', className)}>
      {formatVnd(amount)}
      {unit && <span className="ml-0.5 text-sm font-normal text-muted">{perPeriod(unit)}</span>}
    </span>
  );
}
