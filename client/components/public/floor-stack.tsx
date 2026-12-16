import { cn } from '@/lib/cn';
import type { Floor } from '@/lib/api';

/**
 * Mặt đứng tòa nhà: mỗi tầng một dải, tầng cao ở trên, phần teal = tỉ lệ ghế trống lúc này.
 * Bấm một tầng để chọn (onSelect); không có onSelect thì chỉ để xem.
 */
export function FloorStack({
  floors,
  selectedId,
  onSelect,
  className,
}: {
  floors: Floor[];
  selectedId?: number;
  onSelect?: (floor: Floor) => void;
  className?: string;
}) {
  const ordered = [...floors].sort((a, b) => b.floorNumber - a.floorNumber);
  return (
    <div className={cn('rounded-card bg-white shadow-card ring-1 ring-ink/[0.04] p-4', className)}>
      <p className="mb-3 text-sm font-medium text-ink">Ghế trống theo tầng</p>
      <ol className="space-y-1.5">
        {ordered.map((floor) => {
          const ratio = floor.seatCount ? floor.availableSeatCount / floor.seatCount : 0;
          const selected = floor.id === selectedId;
          const content = (
            <>
              <span className="w-16 shrink-0 text-left text-sm font-medium text-navy">{floor.name}</span>
              <span className="relative h-7 flex-1 overflow-hidden rounded bg-navy-50" aria-hidden="true">
                <span className="absolute inset-y-0 left-0 bg-teal/80" style={{ width: `${Math.round(ratio * 100)}%` }} />
              </span>
              <span className="w-14 shrink-0 text-right text-sm tabular-nums text-muted">
                <span className="font-semibold text-teal">{floor.availableSeatCount}</span>/{floor.seatCount}
              </span>
            </>
          );
          return (
            <li key={floor.id}>
              {onSelect ? (
                <button
                  type="button"
                  onClick={() => onSelect(floor)}
                  aria-pressed={selected}
                  aria-label={`${floor.name}: ${floor.availableSeatCount}/${floor.seatCount} ghế trống`}
                  className={cn(
                    'flex w-full items-center gap-3 rounded-md px-2 py-1 transition-colors hover:bg-subtle',
                    selected && 'bg-subtle ring-1 ring-navy-200',
                  )}
                >
                  {content}
                </button>
              ) : (
                <div className="flex items-center gap-3 px-2 py-1">{content}</div>
              )}
            </li>
          );
        })}
      </ol>
      {/* Mặt đất */}
      <div aria-hidden="true" className="mt-2 h-1 rounded-full bg-navy" />
    </div>
  );
}
