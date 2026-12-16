'use client';

import { Skeleton } from '@/components/ui';
import type { HourSlot, RoomHours } from '@/lib/api';
import { cn } from '@/lib/cn';
import { blockLabel, type HourBlock, hourLabel, pickHour } from '@/lib/hours';

const SLOT_TONE: Record<HourSlot['state'], string> = {
  FREE: 'border-teal/60 bg-white text-teal hover:bg-teal-50',
  HELD: 'border-amber/60 bg-amber-50 text-amber-deep',
  BOOKED: 'border-navy bg-navy text-white',
  PAST: 'border-line bg-subtle text-muted line-through',
};

const SLOT_NAME: Record<HourSlot['state'], string> = { FREE: 'trống', HELD: 'đang có người giữ', BOOKED: 'đã đặt', PAST: 'đã qua' };

/**
 * Lưới khung giờ một ngày (GET /rooms/:id/hours): bấm giờ bắt đầu rồi giờ kết thúc để chọn một khoảng liền nhau.
 * Giờ nghỉ trưa 12:00–13:00 tách hai nhóm, khoảng chọn không qua được giờ nghỉ.
 */
export function HourPicker({
  hours,
  loading,
  value,
  onChange,
}: {
  hours: RoomHours | undefined;
  loading: boolean;
  value: HourBlock | null;
  onChange: (block: HourBlock | null) => void;
}) {
  if (loading && !hours) {
    return <Skeleton className="h-32 w-full rounded-lg" />;
  }
  if (!hours) return null;
  const byHour = new Map(hours.slots.map((slot) => [slot.hour, slot]));
  const isFree = (hour: number) => byHour.get(hour)?.available ?? false;
  const chosen = (hour: number) => value !== null && hour >= value.start && hour < value.start + value.count;
  const groups = [
    { label: 'Sáng', slots: hours.slots.filter((s) => s.hour < 12) },
    { label: 'Chiều và tối', slots: hours.slots.filter((s) => s.hour >= 13) },
  ];

  return (
    <div className="space-y-3">
      {groups.map((group) => (
        <fieldset key={group.label}>
          <legend className="mb-1.5 text-xs font-medium text-muted">{group.label}</legend>
          <div className="grid grid-cols-4 gap-1.5">
            {group.slots.map((slot) => {
              const selected = chosen(slot.hour);
              return (
                <button
                  key={slot.hour}
                  type="button"
                  disabled={!slot.available}
                  aria-pressed={selected}
                  aria-label={`${hourLabel(slot.hour)}–${hourLabel(slot.hour + 1)}, ${SLOT_NAME[slot.state]}`}
                  onClick={() => onChange(pickHour(value, slot.hour, isFree))}
                  className={cn(
                    'h-9 rounded-md border text-sm font-medium tabular-nums transition-colors disabled:cursor-not-allowed',
                    selected ? 'border-amber bg-amber text-ink' : SLOT_TONE[slot.state],
                    !slot.available && slot.state === 'FREE' && 'border-line bg-subtle text-muted',
                  )}
                >
                  {hourLabel(slot.hour)}
                </button>
              );
            })}
          </div>
        </fieldset>
      ))}
      <p className="text-xs text-muted" aria-live="polite">
        {value ? (
          <>
            Đã chọn <strong className="text-ink">{blockLabel(value)}</strong> ({value.count} giờ). Bấm giờ khác để kéo dài hoặc rút ngắn.
          </>
        ) : (
          'Bấm giờ bắt đầu, rồi bấm giờ cuối nếu muốn thuê nhiều giờ liền.'
        )}
      </p>
    </div>
  );
}
