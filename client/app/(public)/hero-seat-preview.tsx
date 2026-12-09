'use client';

import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { SeatLegend, SeatMap, type SeatCell } from '@/components/booking/seat-map';
import { Skeleton } from '@/components/ui';
import { catalogApi } from '@/lib/api';
import { todayVn } from '@/lib/period';
import { queryKeys } from '@/lib/query-keys';
import { seatSlotState } from '@/lib/status';

/**
 * Sơ đồ ghế thật của một phòng hôm nay, đặt ở hero trang chủ: tòa đầu tiên, tầng nhiều ghế nhất,
 * phòng nhiều ghế nhất. Không có dữ liệu thì không hiện gì.
 */
export function HeroSeatPreview() {
  const list = { page: 1, limit: 1 };
  const buildings = useQuery({
    queryKey: queryKeys.buildings.list(list),
    queryFn: ({ signal }) => catalogApi.listBuildings(list, signal),
  });
  const buildingId = buildings.data?.items[0]?.id;
  const building = useQuery({
    queryKey: queryKeys.buildings.detail(buildingId ?? 0),
    queryFn: ({ signal }) => catalogApi.getBuilding(buildingId!, signal),
    enabled: !!buildingId,
  });
  const floor = building.data?.floors.filter((f) => f.seatCount > 0).sort((a, b) => b.seatCount - a.seatCount)[0];
  const rooms = useQuery({
    queryKey: queryKeys.floors.rooms(floor?.id ?? 0),
    queryFn: ({ signal }) => catalogApi.listRooms(floor!.id, signal),
    enabled: !!floor,
  });
  const room = rooms.data?.filter((r) => r.seatCount > 0 && r.status === 'ACTIVE').sort((a, b) => b.seatCount - a.seatCount)[0];
  const period = { startDate: todayVn(), periodUnit: 'DAY' as const, periodCount: 1 };
  const availability = useQuery({
    queryKey: queryKeys.rooms.availability(room?.id ?? 0, period),
    queryFn: ({ signal }) => catalogApi.getRoomAvailability(room!.id, period, signal),
    enabled: !!room,
  });

  const failed = buildings.isError || building.isError || rooms.isError || availability.isError;
  const empty = buildings.data?.items.length === 0 || (building.data && !floor) || (rooms.data && !room);
  if (failed || empty) return null;
  if (!availability.data || !room || !floor || !building.data) return <Skeleton className="h-80 w-full rounded-card" />;

  const cells: SeatCell[] = availability.data.seats.map((seat) => ({
    id: seat.id,
    code: seat.code,
    posX: seat.posX,
    posY: seat.posY,
    state: seatSlotState(seat, true),
  }));
  const free = cells.filter((c) => c.state === 'AVAILABLE').length;

  return (
    <div className="rounded-card border border-line bg-white p-5 shadow-card">
      <div className="mb-4 flex items-start justify-between gap-4">
        <div>
          <p className="text-sm text-muted">
            Hôm nay · {building.data.name} · {floor.name}
          </p>
          <p className="font-display text-lg font-semibold text-navy">{room.name}</p>
        </div>
        <p className="text-right text-sm text-muted">
          <span className="font-display text-2xl font-semibold text-teal tabular-nums">{free}</span>/{cells.length}
          <br />
          ghế trống
        </p>
      </div>
      <SeatMap rows={room.layout?.rows} cols={room.layout?.cols} seats={cells} />
      <div className="mt-4 flex flex-wrap items-end justify-between gap-3">
        <SeatLegend compact />
        <Link href={`/rooms/${room.id}`} className="text-sm font-semibold text-teal hover:underline">
          Chọn ghế ở phòng này →
        </Link>
      </div>
    </div>
  );
}
