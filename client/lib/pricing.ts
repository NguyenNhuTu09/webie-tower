import type { Building, BuildingDetail, Prices, Room, RoomDetail } from './api/types';
import { publicGet } from './seo';

/** Một dòng bảng giá: một phòng, giá ghế thấp nhất trong phòng và giá thuê nguyên phòng. */
export interface PriceRow {
  roomId: number;
  roomName: string;
  buildingId: number;
  buildingName: string;
  floorName: string;
  capacity: number;
  seatCount: number;
  availableSeatCount: number;
  /** Giá ghế thấp nhất theo từng kỳ (ghế đang hoạt động); null = không bán theo kỳ đó */
  seat: Prices;
  /** Giá thuê nguyên phòng; null khi phòng không cho thuê nguyên phòng */
  room: Prices | null;
}

/** Giới hạn số phòng đọc cho trang bảng giá, để trang không chậm khi có nhiều tòa. */
const MAX_ROOMS = 40;

const UNITS = ['hour', 'day', 'week', 'month', 'year'] as const;

function minPrices(list: Prices[]): Prices {
  const out: Prices = { hour: null, day: null, week: null, month: null, year: null };
  for (const unit of UNITS) {
    const values = list.map((p) => p[unit]).filter((v): v is number => v !== null);
    out[unit] = values.length ? Math.min(...values) : null;
  }
  return out;
}

/**
 * Bảng giá thật đọc từ backend phía server (cache vài phút qua publicGet):
 * tòa đang mở → tầng → phòng đang hoạt động → giá từng ghế.
 * Trả null khi backend không trả lời, để trang hiện phần giải thích thay cho bảng.
 */
export async function getPriceRows(): Promise<PriceRow[] | null> {
  const buildings = await publicGet<{ items: Building[] }>('/buildings?limit=100');
  if (!buildings) return null;
  const rows: PriceRow[] = [];
  for (const b of buildings.items) {
    const detail = await publicGet<BuildingDetail>(`/buildings/${b.id}`);
    for (const floor of [...(detail?.floors ?? [])].sort((x, y) => x.floorNumber - y.floorNumber)) {
      const rooms = (await publicGet<Room[]>(`/floors/${floor.id}/rooms`)) ?? [];
      for (const room of rooms.filter((r) => r.status === 'ACTIVE')) {
        if (rows.length >= MAX_ROOMS) return rows;
        const full = await publicGet<RoomDetail>(`/rooms/${room.id}`);
        const seats = (full?.seats ?? []).filter((s) => s.status === 'AVAILABLE');
        rows.push({
          roomId: room.id,
          roomName: room.name,
          buildingId: b.id,
          buildingName: b.name,
          floorName: floor.name,
          capacity: room.capacity,
          seatCount: room.seatCount,
          availableSeatCount: room.availableSeatCount,
          seat: minPrices(seats.map((s) => s.prices)),
          room: room.isWholeRentable ? room.prices : null,
        });
      }
    }
  }
  return rows;
}

/** Giá thấp nhất toàn bảng theo một kỳ, cho dòng "từ ... ₫/ngày". */
export function lowestOf(rows: PriceRow[], unit: (typeof UNITS)[number], kind: 'seat' | 'room'): number | null {
  const values = rows.map((r) => (kind === 'seat' ? r.seat[unit] : r.room?.[unit] ?? null)).filter((v): v is number => v !== null);
  return values.length ? Math.min(...values) : null;
}
