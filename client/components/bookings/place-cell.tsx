import { CodeTile } from '@/components/ui';
import type { Booking } from '@/lib/api';
import { placeCode } from '@/lib/booking';

/** Ô mã chỗ (mã ghế hoặc chữ đầu tên phòng) + tên phòng, dòng phụ "#10 · Ghế 2-10 · Webie Tower, Tầng 2". */
export function PlaceCell({ booking }: { booking: Pick<Booking, 'id' | 'room' | 'seat' | 'building' | 'floor'> }) {
  const code = placeCode(booking);
  return (
    <div className="flex min-w-0 items-center gap-3">
      <CodeTile tone={booking.seat ? 'navy' : 'amber'} className={code.length > 3 ? 'text-xs' : undefined}>
        {code}
      </CodeTile>
      <div className="min-w-0">
        <p className="truncate font-semibold text-ink">{booking.room.name}</p>
        <p className="truncate text-xs text-muted">
          #{booking.id} · {booking.seat ? `Ghế ${booking.seat.code}` : 'Nguyên phòng'} · {booking.building.name}, {booking.floor.name}
        </p>
      </div>
    </div>
  );
}
