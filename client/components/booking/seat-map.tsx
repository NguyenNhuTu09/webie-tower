'use client';

import { cn } from '@/lib/cn';
import { SLOT_STATUS, type SlotState } from '@/lib/status';

export interface SeatCell {
  id: number;
  code: string;
  posX: number;
  posY: number;
  state: SlotState;
}

const CELL: Record<SlotState, string> = {
  AVAILABLE: 'border-teal/60 bg-teal-50 text-teal hover:bg-teal-100 cursor-pointer',
  HELD: 'border-amber bg-amber-100 text-amber-deep',
  BOOKED: 'border-navy bg-navy text-white',
  UNAVAILABLE: 'border-line bg-subtle text-muted line-through',
};

/**
 * Sơ đồ ghế dạng lưới theo posX (cột) / posY (hàng). Chỉ ghế Trống bấm chọn được.
 * Không có layout thì tự suy kích thước lưới từ vị trí ghế.
 */
export function SeatMap({
  rows,
  cols,
  seats,
  selectedId,
  onSelect,
  disabled = false,
}: {
  rows?: number;
  cols?: number;
  seats: SeatCell[];
  selectedId?: number | null;
  onSelect?: (seat: SeatCell) => void;
  /** Khóa chọn (vd. đang thuê nguyên phòng) */
  disabled?: boolean;
}) {
  const gridRows = Math.max(rows ?? 0, ...seats.map((s) => s.posY + 1), 1);
  const gridCols = Math.max(cols ?? 0, ...seats.map((s) => s.posX + 1), 1);
  const byPos = new Map(seats.map((seat) => [`${seat.posX}:${seat.posY}`, seat]));

  return (
    <div className="overflow-x-auto pb-1">
      <div
        role="grid"
        aria-label="Sơ đồ ghế"
        className="grid w-max gap-2"
        style={{ gridTemplateColumns: `repeat(${gridCols}, minmax(2.75rem, 3.5rem))` }}
      >
        {Array.from({ length: gridRows * gridCols }, (_, index) => {
          const x = index % gridCols;
          const y = Math.floor(index / gridCols);
          const seat = byPos.get(`${x}:${y}`);
          if (!seat) return <div key={index} aria-hidden="true" className="aspect-square rounded-md border border-dashed border-line/60" />;
          const selected = seat.id === selectedId;
          const selectable = seat.state === 'AVAILABLE' && !disabled && !!onSelect;
          return (
            <button
              key={index}
              type="button"
              role="gridcell"
              aria-selected={selected}
              aria-label={`Ghế ${seat.code}: ${SLOT_STATUS[seat.state].label}`}
              title={`${seat.code} · ${SLOT_STATUS[seat.state].label}`}
              disabled={!selectable}
              onClick={() => onSelect?.(seat)}
              className={cn(
                'aspect-square rounded-md border text-[11px] font-semibold transition-colors disabled:cursor-not-allowed',
                selected ? 'border-teal bg-teal text-white ring-2 ring-amber ring-offset-2' : CELL[seat.state],
                disabled && seat.state === 'AVAILABLE' && 'opacity-60',
              )}
            >
              {seat.code}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** Chú thích màu dưới sơ đồ */
export function SeatLegend() {
  const items: Array<{ state: SlotState; mark: string }> = [
    { state: 'AVAILABLE', mark: 'border-teal/60 bg-teal-50' },
    { state: 'HELD', mark: 'border-amber bg-amber-100' },
    { state: 'BOOKED', mark: 'border-navy bg-navy' },
    { state: 'UNAVAILABLE', mark: 'border-line bg-subtle' },
  ];
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-2 text-xs text-muted">
      {items.map((item) => (
        <li key={item.state} className="flex items-center gap-1.5">
          <span aria-hidden="true" className={cn('size-3.5 rounded border', item.mark)} />
          {SLOT_STATUS[item.state].label}
        </li>
      ))}
      <li className="flex items-center gap-1.5">
        <span aria-hidden="true" className="size-3.5 rounded border border-teal bg-teal ring-2 ring-amber ring-offset-1" />
        Đang chọn
      </li>
    </ul>
  );
}
