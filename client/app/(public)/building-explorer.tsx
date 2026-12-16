'use client';

import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useState, type CSSProperties } from 'react';
import { SeatLegend, SeatMap, type SeatCell } from '@/components/booking/seat-map';
import { ErrorState, Skeleton } from '@/components/ui';
import { catalogApi } from '@/lib/api';
import type { Floor } from '@/lib/api/types';
import { cn } from '@/lib/cn';
import { todayVn } from '@/lib/period';
import { queryKeys } from '@/lib/query-keys';
import { seatSlotState } from '@/lib/status';

/** Số cửa sổ tối đa mỗi tầng; tầng nhiều ghế hơn thì mỗi cửa sổ đại diện cho vài ghế. */
const MAX_WINDOWS = 16;

/**
 * Mặt tiền tòa nhà "sáng đèn": mỗi tầng một dải cửa sổ, cửa sổ sáng là ghế còn trống, tối là ghế đã có người.
 * Bấm một tầng để xem sơ đồ ghế hôm nay của phòng lớn nhất tầng đó. Số liệu lấy từ GET /buildings/:id.
 */
export function BuildingExplorer() {
  const list = { page: 1, limit: 3 };
  const buildings = useQuery({
    queryKey: queryKeys.buildings.list(list),
    queryFn: ({ signal }) => catalogApi.listBuildings(list, signal),
  });
  const [buildingId, setBuildingId] = useState<number | null>(null);
  const currentId = buildingId ?? buildings.data?.items[0]?.id;
  const building = useQuery({
    queryKey: queryKeys.buildings.detail(currentId ?? 0),
    queryFn: ({ signal }) => catalogApi.getBuilding(currentId!, signal),
    enabled: !!currentId,
  });
  const [floorId, setFloorId] = useState<number | null>(null);

  if (buildings.isError || building.isError) {
    return <ErrorState message="Chưa tải được thông tin tòa nhà." onRetry={() => (buildings.isError ? buildings.refetch() : building.refetch())} />;
  }
  if (buildings.data?.items.length === 0) return null;
  if (!building.data) return <Skeleton className="h-[28rem] w-full rounded-card" />;

  const floors = [...building.data.floors].sort((a, b) => b.floorNumber - a.floorNumber);
  const busiest = [...floors].sort((a, b) => b.seatCount - a.seatCount)[0];
  const selected = floors.find((f) => f.id === floorId) ?? busiest;
  const free = floors.reduce((sum, f) => sum + f.availableSeatCount, 0);
  const total = floors.reduce((sum, f) => sum + f.seatCount, 0);

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,28rem)_minmax(0,1fr)] lg:gap-12">
      <div className="min-w-0">
        {buildings.data && buildings.data.items.length > 1 && (
          <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="Chọn tòa nhà">
            {buildings.data.items.map((b) => (
              <button
                key={b.id}
                type="button"
                aria-pressed={b.id === currentId}
                onClick={() => {
                  setBuildingId(b.id);
                  setFloorId(null);
                }}
                className={cn(
                  'rounded-full border px-3 py-1 text-sm font-medium transition-colors',
                  b.id === currentId ? 'border-navy bg-navy text-white' : 'border-line text-navy hover:bg-navy-50',
                )}
              >
                {b.name}
              </button>
            ))}
          </div>
        )}
        <Facade name={building.data.name} floors={floors} free={free} total={total} selectedId={selected?.id} onSelect={(f) => setFloorId(f.id)} />
      </div>
      {selected ? (
        <FloorPanel key={selected.id} floor={selected} buildingName={building.data.name} />
      ) : (
        <p className="text-muted">Tòa này chưa có tầng nào mở bán.</p>
      )}
    </div>
  );
}

function Facade({
  name,
  floors,
  free,
  total,
  selectedId,
  onSelect,
}: {
  name: string;
  floors: Floor[];
  free: number;
  total: number;
  selectedId?: number;
  onSelect: (floor: Floor) => void;
}) {
  let windowIndex = 0;
  return (
    <figure aria-label={`Mặt tiền ${name}: ${free}/${total} ghế trống hôm nay`}>
      {/* Mái: bảng tên và bảng số ghế trống */}
      <div className="mx-6 flex items-end justify-between rounded-t-lg bg-navy-900 px-4 pt-3 pb-2 text-white">
        <span className="font-display text-sm font-semibold">{name}</span>
        <span className="text-xs text-white/70">
          <span className="font-display text-base font-semibold text-teal-100 tabular-nums">{free}</span>/{total} ghế trống
        </span>
      </div>
      <ol className="rounded-t-md bg-navy px-3 pt-3 pb-1">
        {floors.map((floor) => {
          const count = Math.min(floor.seatCount, MAX_WINDOWS);
          const perWindow = floor.seatCount > MAX_WINDOWS ? floor.seatCount / MAX_WINDOWS : 1;
          const litCount = Math.round(floor.availableSeatCount / perWindow);
          const lit = spreadLit(count, litCount);
          const active = floor.id === selectedId;
          return (
            <li key={floor.id}>
              <button
                type="button"
                onClick={() => onSelect(floor)}
                aria-pressed={active}
                aria-label={`${floor.name}: ${floor.availableSeatCount}/${floor.seatCount} ghế trống`}
                className={cn(
                  'group mb-2 flex w-full items-center gap-3 rounded-md px-2 py-2 text-left outline-offset-2 transition-colors',
                  active ? 'bg-white/10 ring-2 ring-amber' : 'hover:bg-white/5',
                )}
              >
                <span className={cn('w-14 shrink-0 text-xs font-semibold', active ? 'text-amber' : 'text-white/70 group-hover:text-white')}>{floor.name}</span>
                <span className="grid flex-1 grid-cols-8 gap-1.5" aria-hidden="true">
                  {count === 0 ? (
                    <span className="col-span-8 h-6 rounded-sm border border-dashed border-white/20" />
                  ) : (
                    lit.map((on, i) => (
                      <span
                        key={i}
                        className={cn('facade-window h-6 rounded-sm', on ? 'bg-teal-100 shadow-[0_0_10px_rgb(200_232_227/0.55)]' : 'bg-navy-900')}
                        style={{ '--i': windowIndex++ } as CSSProperties}
                      />
                    ))
                  )}
                </span>
                <span className="w-10 shrink-0 text-right text-xs text-white/70 tabular-nums">
                  <span className="font-semibold text-white">{floor.availableSeatCount}</span>/{floor.seatCount}
                </span>
              </button>
            </li>
          );
        })}
        {/* Sảnh tầng trệt với cửa ra vào */}
        <li aria-hidden="true" className="flex items-end justify-center gap-3 border-t border-white/10 pt-3">
          <span className="h-8 w-16 rounded-t-sm bg-navy-900" />
          <span className="h-10 w-12 rounded-t-md bg-amber/90" />
          <span className="h-8 w-16 rounded-t-sm bg-navy-900" />
        </li>
      </ol>
      <div aria-hidden="true" className="h-1.5 rounded-full bg-ink" />
      <figcaption className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
        <span className="inline-flex items-center gap-1.5">
          <span className="size-3 rounded-sm bg-teal-100 ring-1 ring-teal/40" /> Cửa sáng: ghế còn trống
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="size-3 rounded-sm bg-navy-900" /> Cửa tối: đã có người thuê
        </span>
      </figcaption>
    </figure>
  );
}

/** Rải các cửa sổ sáng đều trên dải thay vì dồn về một phía, cố định giữa các lần render. */
function spreadLit(count: number, litCount: number): boolean[] {
  const result = Array.from({ length: count }, () => false);
  if (count === 0) return result;
  for (let k = 0; k < Math.min(litCount, count); k++) result[Math.floor(((k + 0.5) * count) / Math.max(litCount, 1))] = true;
  // Làm tròn có thể trùng chỗ: bù vào ô trống đầu tiên
  let missing = Math.min(litCount, count) - result.filter(Boolean).length;
  for (let i = 0; missing > 0 && i < count; i++) {
    if (!result[i]) {
      result[i] = true;
      missing--;
    }
  }
  return result;
}

/** Bên phải mặt tiền: các phòng của tầng đang chọn và sơ đồ ghế hôm nay của phòng đang chọn. */
function FloorPanel({ floor, buildingName }: { floor: Floor; buildingName: string }) {
  const rooms = useQuery({
    queryKey: queryKeys.floors.rooms(floor.id),
    queryFn: ({ signal }) => catalogApi.listRooms(floor.id, signal),
  });
  const [roomId, setRoomId] = useState<number | null>(null);
  const active = (rooms.data ?? []).filter((r) => r.status === 'ACTIVE');
  const room = active.find((r) => r.id === roomId) ?? [...active].sort((a, b) => b.seatCount - a.seatCount)[0];
  const period = { startDate: todayVn(), periodUnit: 'DAY' as const, periodCount: 1 };
  const availability = useQuery({
    queryKey: queryKeys.rooms.availability(room?.id ?? 0, period),
    queryFn: ({ signal }) => catalogApi.getRoomAvailability(room!.id, period, signal),
    enabled: !!room && room.seatCount > 0,
  });

  const cells: SeatCell[] =
    availability.data?.seats.map((seat) => ({ id: seat.id, code: seat.code, posX: seat.posX, posY: seat.posY, state: seatSlotState(seat, true) })) ?? [];
  const freeCount = cells.filter((c) => c.state === 'AVAILABLE').length;

  return (
    <div className="min-w-0 rounded-card bg-white shadow-card ring-1 ring-ink/[0.04] p-5 sm:p-6">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm text-muted">{buildingName}, hôm nay</p>
          <h3 className="font-display text-2xl font-semibold text-navy">{floor.name}</h3>
        </div>
        <p className="text-right text-sm text-muted">
          <span className="font-display text-2xl font-semibold text-teal tabular-nums">{floor.availableSeatCount}</span>/{floor.seatCount}
          <br />
          ghế trống trên tầng
        </p>
      </div>

      {rooms.isPending ? (
        <Skeleton className="h-64 rounded-lg" />
      ) : rooms.isError ? (
        <ErrorState message={rooms.error.message} onRetry={() => rooms.refetch()} />
      ) : !room ? (
        <p className="text-muted">Tầng này chưa có phòng mở bán.</p>
      ) : (
        <>
          {active.length > 1 && (
            <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="Chọn phòng">
              {active.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  aria-pressed={r.id === room.id}
                  onClick={() => setRoomId(r.id)}
                  className={cn(
                    'rounded-full border px-3 py-1 text-sm font-medium transition-colors',
                    r.id === room.id ? 'border-navy bg-navy text-white' : 'border-line text-navy hover:bg-navy-50',
                  )}
                >
                  {r.name}
                </button>
              ))}
            </div>
          )}
          <p className="mb-3 font-display text-lg font-semibold text-navy">
            {room.name}
            {room.seatCount > 0 && availability.data && (
              <span className="ml-2 text-sm font-normal text-muted">
                {freeCount}/{cells.length} ghế trống
              </span>
            )}
          </p>
          {room.seatCount === 0 ? (
            <p className="text-sm text-muted">Phòng này chỉ cho thuê nguyên phòng, tối đa {room.capacity} người.</p>
          ) : availability.isError ? (
            <ErrorState message={availability.error.message} onRetry={() => availability.refetch()} />
          ) : !availability.data ? (
            <Skeleton className="h-56 rounded-lg" />
          ) : (
            <div className="seat-cascade">
              <SeatMap rows={room.layout?.rows} cols={room.layout?.cols} seats={cells} />
            </div>
          )}
          <div className="mt-4 flex flex-wrap items-end justify-between gap-3">
            {room.seatCount > 0 ? <SeatLegend compact /> : <span />}
            <Link href={`/rooms/${room.id}`} className="text-sm font-semibold text-teal hover:underline">
              {room.seatCount > 0 ? 'Chọn ghế ở phòng này' : 'Xem phòng này'}
            </Link>
          </div>
        </>
      )}
    </div>
  );
}
