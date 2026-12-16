'use client';

import { keepPreviousData, useQueries, useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useParams, usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { BookingPanel, type BookingSelection } from '@/components/booking/booking-panel';
import { HourPicker } from '@/components/booking/hour-picker';
import { PeriodControls } from '@/components/booking/period-controls';
import { FloorMap, type MapState } from '@/components/plan/floor-map';
import { Button, Card, CardBody, CardHeader, EmptyState, ErrorState, PriceTag, Skeleton } from '@/components/ui';
import { ApiError, catalogApi, type Floor, type FloorPlanDetail, type PeriodUnit, type Room, type RoomAvailability, type RoomHours, type Seat } from '@/lib/api';
import { UNIT_NAMES } from '@/lib/booking';
import { cn } from '@/lib/cn';
import { PERIOD_LABELS } from '@/lib/format';
import { blockFree, HOURLY_SLOTS } from '@/lib/hours';
import { MAX_PERIOD_COUNT, PERIOD_UNITS, priceFor, sellableUnits, todayVn } from '@/lib/period';
import { ROOM_TYPE_LABEL, SEAT_KIND_LABEL } from '@/lib/plan';
import { queryKeys } from '@/lib/query-keys';
import { seatSlotState } from '@/lib/status';

/** Tầng vừa xem, để biết thang máy đang đi lên hay đi xuống khi đổi tầng. */
const LAST_FLOOR_KEY = 'webie.lastFloor';

type Layout = 'rooms' | 'hall';

interface FloorSelection extends Omit<BookingSelection, 'mode' | 'seatId' | 'startHour'> {
  seatId: number | null;
  roomId: number | null;
  /** Thuê theo giờ: giờ bắt đầu, periodCount = số giờ */
  startHour: number | null;
  /** Tầng có hội trường gộp: xem các phòng riêng hay cả hội trường */
  layout: Layout;
}

const ALL_UNITS: PeriodUnit[] = [...PERIOD_UNITS, 'HOUR'];

/** Đọc lựa chọn từ URL (?start=&unit=&count=&hour=&layout=&seat=|room=), giá trị sai thì dùng mặc định. */
function readSelection(params: URLSearchParams, units: PeriodUnit[]): FloorSelection {
  const today = todayVn();
  const unitParam = params.get('unit') as PeriodUnit | null;
  const periodUnit = unitParam && ALL_UNITS.includes(unitParam) ? unitParam : (units[0] ?? 'DAY');
  const start = params.get('start');
  const count = Number(params.get('count'));
  const seat = Number(params.get('seat'));
  const room = Number(params.get('room'));
  const hour = Number(params.get('hour'));
  const startHour = periodUnit === 'HOUR' && params.get('hour') !== null && HOURLY_SLOTS.includes(hour) ? hour : null;
  return {
    startDate: start && /^\d{4}-\d{2}-\d{2}$/.test(start) && start >= today ? start : today,
    periodUnit,
    periodCount: Number.isInteger(count) && count >= 1 ? Math.min(count, MAX_PERIOD_COUNT[periodUnit]) : 1,
    seatId: Number.isInteger(seat) && seat > 0 ? seat : null,
    roomId: Number.isInteger(room) && room > 0 && !(seat > 0) ? room : null,
    startHour,
    layout: params.get('layout') === 'hall' ? 'hall' : 'rooms',
  };
}

function periodQuery(selection: Pick<FloorSelection, 'startDate' | 'periodUnit' | 'periodCount'>): URLSearchParams {
  return new URLSearchParams({ start: selection.startDate, unit: selection.periodUnit, count: String(selection.periodCount) });
}

/** Đơn vị bán được trên tầng: ngày/tuần/tháng/năm trước, theo giờ sau (tầng chỉ có phòng họp thì mặc định theo giờ). */
function floorUnits(rooms: Room[], seats: Seat[]): PeriodUnit[] {
  const whole = rooms.filter((r) => r.isWholeRentable);
  const units = sellableUnits(...whole.map((r) => r.prices), ...seats.map((s) => s.prices));
  return whole.some((r) => r.prices.hour !== null) ? [...units, 'HOUR'] : units;
}

/** /buildings/[id]/floors/[floorId]: sơ đồ ảnh của tầng, chọn ghế hoặc phòng rồi giữ chỗ. */
export function FloorView() {
  const params = useParams<{ id: string; floorId: string }>();
  const buildingId = Number(params.id);
  const floorId = Number(params.floorId);
  const valid = Number.isInteger(buildingId) && buildingId > 0 && Number.isInteger(floorId) && floorId > 0;
  const plan = useQuery({
    queryKey: queryKeys.floors.plan(floorId),
    queryFn: ({ signal }) => catalogApi.getFloorPlan(floorId, signal),
    enabled: valid,
  });
  const building = useQuery({
    queryKey: queryKeys.buildings.detail(buildingId),
    queryFn: ({ signal }) => catalogApi.getBuilding(buildingId, signal),
    enabled: valid,
  });

  if (!valid || (plan.error instanceof ApiError && plan.error.status === 404) || (plan.data && plan.data.building.id !== buildingId)) {
    return (
      <Page>
        <EmptyState
          title="Không tìm thấy tầng"
          description="Tầng không tồn tại hoặc tòa nhà đã ngừng hoạt động."
          action={
            <Link href={valid ? `/buildings/${buildingId}` : '/buildings'} className="text-sm font-semibold text-teal hover:underline">
              Về trang tòa nhà
            </Link>
          }
        />
      </Page>
    );
  }
  if (plan.isError) {
    return (
      <Page>
        <ErrorState message={plan.error.message} onRetry={() => plan.refetch()} />
      </Page>
    );
  }
  if (plan.isPending) {
    return (
      <Page>
        <Skeleton className="h-8 w-1/3" />
        <Skeleton className="mt-6 aspect-[16/10] w-full rounded-card" />
      </Page>
    );
  }
  const floors = [...(building.data?.floors ?? [plan.data.floor])].sort((a, b) => b.floorNumber - a.floorNumber);
  return <FloorBooking key={floorId} detail={plan.data} floors={floors} />;
}

function Page({ children }: { children: React.ReactNode }) {
  return <div className="mx-auto w-full max-w-7xl py-10 px-5 sm:px-8 lg:px-12">{children}</div>;
}

function FloorBooking({ detail, floors }: { detail: FloorPlanDetail; floors: Floor[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { floor, building } = detail;

  // Hội trường gộp (có phòng con, vd. tầng 7): nút gạt giữa các phòng riêng và cả hội trường, mỗi bên một ảnh.
  const hall = detail.rooms.find((room) => room.combines.length > 0) ?? null;
  const partRooms = detail.rooms.filter((room) => room.combines.length === 0);
  const partSeats = detail.seats.filter((seat) => partRooms.some((r) => r.id === seat.roomId));
  const units = floorUnits(hall ? [...partRooms, hall] : partRooms, partSeats);
  const selection = readSelection(searchParams, units);
  const layout: Layout = hall && selection.layout === 'hall' ? 'hall' : 'rooms';
  const rooms = layout === 'hall' && hall ? [hall] : partRooms;
  const roomById = new Map(rooms.map((room) => [room.id, room]));
  const seats = layout === 'hall' ? [] : partSeats;
  const isHour = selection.periodUnit === 'HOUR';

  // Hướng "thang máy": so với tầng xem trước đó trong phiên này.
  const [enter] = useState(() => {
    if (typeof window === 'undefined') return 'up';
    const last = window.sessionStorage.getItem(LAST_FLOOR_KEY);
    window.sessionStorage.setItem(LAST_FLOOR_KEY, `${building.id}:${floor.floorNumber}`);
    const [lastBuilding, lastNumber] = (last ?? '').split(':').map(Number);
    return lastBuilding === building.id && lastNumber > floor.floorNumber ? 'down' : 'up';
  });

  function update(changes: Partial<FloorSelection>) {
    const next = { ...selection, ...changes };
    // Đổi ngày, đơn vị hay phòng thì khung giờ cũ không còn đúng.
    const keepHour =
      next.periodUnit === 'HOUR' && next.startDate === selection.startDate && next.roomId === selection.roomId && next.layout === selection.layout;
    if (!keepHour && !('startHour' in changes)) {
      next.startHour = null;
      if (next.periodUnit === 'HOUR') next.periodCount = 1;
    }
    const params = periodQuery(next);
    if (next.periodUnit === 'HOUR' && next.startHour !== null) params.set('hour', String(next.startHour));
    if (hall && next.layout === 'hall') params.set('layout', 'hall');
    if (next.seatId) params.set('seat', String(next.seatId));
    else if (next.roomId) params.set('room', String(next.roomId));
    router.replace(`${pathname}?${params}`, { scroll: false });
  }

  const period = { startDate: selection.startDate, periodUnit: selection.periodUnit, periodCount: selection.periodCount };
  // Theo ngày trở lên: chỗ trống cả kỳ của từng phòng. Theo giờ: lịch từng giờ trong ngày của các phòng bán theo giờ.
  const checkRooms =
    floor.isBookable && !isHour ? rooms.filter((r) => r.status === 'ACTIVE' && (r.isWholeRentable || r.seatCount > 0)) : [];
  const hourRooms = floor.isBookable && isHour ? rooms.filter((r) => r.status === 'ACTIVE' && r.isWholeRentable && r.prices.hour !== null) : [];
  const hourQueries = useQueries({
    queries: hourRooms.map((room) => ({
      queryKey: queryKeys.rooms.hours(room.id, { date: selection.startDate }),
      queryFn: ({ signal }: { signal: AbortSignal }) => catalogApi.getRoomHours(room.id, { date: selection.startDate }, signal),
      placeholderData: keepPreviousData,
    })),
  });
  const hoursByRoom = new Map<number, RoomHours>();
  hourQueries.forEach((q, i) => q.data && hoursByRoom.set(hourRooms[i].id, q.data));
  const availability = useQueries({
    queries: checkRooms.map((room) => ({
      queryKey: queryKeys.rooms.availability(room.id, period),
      queryFn: ({ signal }: { signal: AbortSignal }) => catalogApi.getRoomAvailability(room.id, period, signal),
      placeholderData: keepPreviousData,
    })),
  });
  const availByRoom = new Map<number, RoomAvailability>();
  availability.forEach((q, i) => q.data && availByRoom.set(checkRooms[i].id, q.data));
  const seatAvail = new Map([...availByRoom.values()].flatMap((a) => a.seats.map((s) => [s.id, s] as const)));
  const checking = availability.some((q) => q.isPending) || hourQueries.some((q) => q.isPending);
  const firstRange = availability.find((q) => q.data)?.data;

  const seatState = (seat: Seat): MapState => {
    const room = roomById.get(seat.roomId);
    const avail = seatAvail.get(seat.id);
    if (!room || !avail || !floor.isBookable || priceFor(seat.prices, selection.periodUnit) === null) return 'UNAVAILABLE';
    return seatSlotState(avail, room.status === 'ACTIVE');
  };
  const roomState = (room: Room): MapState => {
    if (!room.isWholeRentable) return room.seatCount > 0 ? 'AREA' : 'UNAVAILABLE';
    if (!floor.isBookable || room.status !== 'ACTIVE') return 'UNAVAILABLE';
    if (priceFor(room.prices, selection.periodUnit) === null) return 'VIEW';
    if (isHour) {
      const hours = hoursByRoom.get(room.id);
      if (!hours) return 'UNAVAILABLE';
      if (hours.slots.some((s) => s.available)) return 'AVAILABLE';
      if (hours.slots.every((s) => s.state === 'PAST')) return 'UNAVAILABLE';
      return hours.slots.some((s) => s.state === 'HELD') ? 'HELD' : 'BOOKED';
    }
    const avail = availByRoom.get(room.id);
    if (!avail) return 'UNAVAILABLE';
    return avail.wholeRoomAvailable ? 'AVAILABLE' : 'BOOKED';
  };

  const selectedSeat = selection.seatId ? (seats.find((s) => s.id === selection.seatId && seatState(s) === 'AVAILABLE') ?? null) : null;
  const selectedRoomCandidate = selection.roomId ? (roomById.get(selection.roomId) ?? null) : null;
  const selectedRoomState = selectedRoomCandidate ? roomState(selectedRoomCandidate) : null;
  const selectedRoom = selectedRoomState === 'AVAILABLE' || selectedRoomState === 'VIEW' ? selectedRoomCandidate : null;
  const freeSeats = seats.filter((s) => seatState(s) === 'AVAILABLE').length;
  const freeRooms = rooms.filter((r) => roomState(r) === 'AVAILABLE').length;

  let panel: React.ReactNode;
  if (!floor.isBookable) {
    panel = <FloorInfo floor={floor} note="Tầng tiện ích, chỉ để xem. Không đặt chỗ ở tầng này." />;
  } else if (selectedSeat) {
    const room = roomById.get(selectedSeat.roomId)!;
    panel = (
      <BookingPanel
        room={room}
        selection={{ ...period, mode: 'seat', seatId: selectedSeat.id }}
        seatCode={selectedSeat.code}
        prices={selectedSeat.prices}
        wholeRoomAvailable={false}
        checking={checking}
        title={`Ghế ${selectedSeat.code} · ${SEAT_KIND_LABEL[selectedSeat.kind]}`}
      />
    );
  } else if (selectedRoom && selectedRoomState === 'AVAILABLE' && isHour) {
    const hours = hoursByRoom.get(selectedRoom.id);
    const block = selection.startHour !== null ? { start: selection.startHour, count: selection.periodCount } : null;
    const isFree = (hour: number) => hours?.slots.find((s) => s.hour === hour)?.available ?? false;
    panel = (
      <BookingPanel
        room={selectedRoom}
        selection={{ ...period, mode: 'room', seatId: null, startHour: selection.startHour }}
        seatCode={null}
        prices={selectedRoom.prices}
        wholeRoomAvailable={block === null || blockFree(block, isFree)}
        checking={checking}
        title={selectedRoom.name}
      >
        <HourPicker
          hours={hours}
          loading={checking}
          value={block}
          onChange={(next) => update({ startHour: next?.start ?? null, periodCount: next?.count ?? 1 })}
        />
      </BookingPanel>
    );
  } else if (selectedRoom && selectedRoomState === 'AVAILABLE') {
    panel = (
      <BookingPanel
        room={selectedRoom}
        selection={{ ...period, mode: 'room', seatId: null }}
        seatCode={null}
        prices={selectedRoom.prices}
        wholeRoomAvailable
        checking={checking}
        title={selectedRoom.name}
      />
    );
  } else if (selectedRoom) {
    panel = <RoomInfo room={selectedRoom} unit={selection.periodUnit} onUseUnit={(periodUnit) => update({ periodUnit, periodCount: 1, startHour: null })} />;
  } else {
    panel = (
      <FloorInfo
        floor={floor}
        note={
          checking
            ? 'Đang kiểm tra chỗ trống…'
            : isHour
              ? freeRooms > 0
                ? `${freeRooms} phòng còn giờ trống trong ngày đã chọn. Bấm vào phòng màu xanh trên sơ đồ để chọn giờ.`
                : 'Không còn giờ trống trong ngày đã chọn. Thử ngày khác.'
              : `${freeSeats > 0 ? `${freeSeats} ghế` : ''}${freeSeats > 0 && freeRooms > 0 ? ' và ' : ''}${freeRooms > 0 ? `${freeRooms} phòng` : ''}${freeSeats + freeRooms > 0 ? ' còn trống trong kỳ đã chọn. Bấm vào chỗ màu xanh trên sơ đồ để đặt.' : `Không còn chỗ trống theo ${PERIOD_LABELS[selection.periodUnit]} trong kỳ đã chọn.`}`
        }
      />
    );
  }

  return (
    <div className="mx-auto w-full max-w-7xl py-10 px-5 sm:px-8 lg:px-12">
      <nav className="mb-3 text-sm text-muted">
        <Link href="/buildings" className="hover:text-navy">
          Tòa nhà
        </Link>{' '}
        /{' '}
        <Link href={`/buildings/${building.id}`} className="hover:text-navy">
          {building.name}
        </Link>{' '}
        / <span className="text-ink">{floor.name}</span>
      </nav>
      <header className="mb-6">
        <h1 className="text-2xl font-semibold text-navy sm:text-3xl">{floor.name}</h1>
        {floor.description && <p className="mt-1 text-muted">{floor.description}</p>}
      </header>

      {floor.isBookable && (
        <PeriodControls
          className="mb-6"
          selection={selection}
          units={units}
          onChange={(changes) => update(changes)}
          range={firstRange ? { startAt: firstRange.startAt, lastDay: firstRange.to } : null}
        />
      )}

      <div className="grid gap-6 lg:grid-cols-[9rem_minmax(0,1fr)_22rem]">
        <FloorSwitcher floors={floors} current={floor.id} buildingId={building.id} query={periodQuery(selection)} />

        <div className="min-w-0 space-y-4">
          {hall && floor.plan && (
            <LayoutToggle
              value={layout}
              partCount={hall.combines.length}
              hallCapacity={hall.capacity}
              onChange={(next) => update({ layout: next, roomId: next === 'hall' ? hall.id : null, seatId: null })}
            />
          )}
          {floor.plan ? (
            <div key={layout} className={cn(enter === 'down' ? 'floor-enter-down' : 'floor-enter-up')}>
              <FloorMap
                plan={floor.plan}
                image={layout === 'hall' ? hall?.planImage : null}
                rooms={rooms}
                seats={seats}
                roomState={roomState}
                seatState={seatState}
                selectedRoomId={selectedRoom?.id ?? null}
                selectedSeatId={selectedSeat?.id ?? null}
                onSelectRoom={(room) => update({ roomId: room.id === selection.roomId ? null : room.id, seatId: null })}
                onSelectSeat={(seat) => update({ seatId: seat.id === selection.seatId ? null : seat.id, roomId: null })}
                alt={`Sơ đồ ${floor.name}, ${building.name}`}
                className={cn(checking && 'opacity-90')}
              />
              <MapLegend />
            </div>
          ) : (
            <NoPlan rooms={rooms} />
          )}
          {floor.isBookable && floor.plan && (
            <SpotList
              rooms={rooms}
              seats={seats}
              roomState={roomState}
              seatState={seatState}
              selectedRoomId={selectedRoom?.id ?? null}
              selectedSeatId={selectedSeat?.id ?? null}
              onSelectRoom={(room) => update({ roomId: room.id, seatId: null })}
              onSelectSeat={(seat) => update({ seatId: seat.id, roomId: null })}
            />
          )}
        </div>

        <div className="lg:sticky lg:top-24 lg:h-fit">{panel}</div>
      </div>
    </div>
  );
}

/** Tầng có hội trường gộp: chọn thuê từng phòng họp hay cả sàn làm hội nghị (đổi ảnh và danh sách phòng). */
function LayoutToggle({
  value,
  partCount,
  hallCapacity,
  onChange,
}: {
  value: Layout;
  partCount: number;
  hallCapacity: number;
  onChange: (layout: Layout) => void;
}) {
  const options: Array<{ value: Layout; label: string; hint: string }> = [
    { value: 'rooms', label: `${partCount} phòng họp`, hint: 'Thuê từng phòng riêng' },
    { value: 'hall', label: 'Hội nghị toàn sàn', hint: `Gộp cả sàn, ${hallCapacity} chỗ` },
  ];
  return (
    <div role="radiogroup" aria-label="Bố trí tầng" className="inline-flex rounded-lg border border-line bg-white p-1">
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => !active && onChange(option.value)}
            className={cn('rounded-md px-3 py-1.5 text-left text-sm transition-colors', active ? 'bg-navy text-white' : 'text-ink hover:bg-navy-50')}
          >
            <span className="block font-semibold">{option.label}</span>
            <span className={cn('block text-xs', active ? 'text-white/75' : 'text-muted')}>{option.hint}</span>
          </button>
        );
      })}
    </div>
  );
}

/** Danh sách tầng dạng thang máy: tầng cao ở trên, giữ nguyên kỳ thuê khi đổi tầng. */
function FloorSwitcher({ floors, current, buildingId, query }: { floors: Floor[]; current: number; buildingId: number; query: URLSearchParams }) {
  const activeRef = useRef<HTMLAnchorElement>(null);
  // Màn hình nhỏ: danh sách tầng cuộn ngang, đưa tầng đang xem vào giữa.
  useEffect(() => {
    activeRef.current?.scrollIntoView({ block: 'nearest', inline: 'center' });
  }, [current]);
  return (
    <nav aria-label="Chọn tầng" className="-mx-5 overflow-x-auto px-5 lg:mx-0 lg:overflow-visible lg:px-0">
      <ol className="flex gap-2 lg:sticky lg:top-24 lg:flex-col">
        {floors.map((f) => {
          const active = f.id === current;
          return (
            <li key={f.id} className="shrink-0">
              <Link
                href={`/buildings/${buildingId}/floors/${f.id}?${query}`}
                ref={active ? activeRef : undefined}
                aria-current={active ? 'page' : undefined}
                scroll={false}
                className={cn(
                  'flex items-center justify-between gap-3 rounded-lg border px-3 py-2 text-sm transition-colors lg:w-full',
                  active ? 'border-navy bg-navy text-white' : 'border-line bg-white text-ink hover:border-navy/40',
                )}
              >
                <span className="font-semibold tabular-nums">{floorCode(f.floorNumber)}</span>
                <span className={cn('text-xs', active ? 'text-white/80' : f.isBookable && f.availableSeatCount > 0 ? 'text-teal' : 'text-muted')}>
                  {f.isBookable ? (f.seatCount > 0 ? `${f.availableSeatCount} trống` : `${f.roomCount} phòng`) : 'Chỉ xem'}
                </span>
              </Link>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

/** Mã tầng ngắn cho nút thang máy: số âm là hầm (B1), còn lại T1, T2… */
function floorCode(n: number): string {
  return n < 0 ? `B${-n}` : `T${n}`;
}

function MapLegend() {
  const item = (className: string, label: string) => (
    <span className="flex items-center gap-1.5">
      <span className={cn('size-3 rounded-full border', className)} />
      {label}
    </span>
  );
  return (
    <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-muted">
      {item('border-teal bg-teal', 'Trống')}
      {item('border-amber bg-amber', 'Giữ chỗ')}
      {item('border-navy bg-navy', 'Đã đặt')}
      {item('border-slate-400 bg-slate-300', 'Không khả dụng')}
      {item('border-amber bg-white ring-2 ring-amber', 'Đang chọn')}
    </div>
  );
}

const SPOT_TONE: Record<MapState, string> = {
  AVAILABLE: 'border-teal/60 bg-teal-50 text-teal hover:bg-teal-100',
  HELD: 'border-amber bg-amber-100 text-amber-deep',
  BOOKED: 'border-navy bg-navy text-white',
  UNAVAILABLE: 'border-line bg-subtle text-muted',
  VIEW: 'border-line bg-white text-ink hover:border-navy/40',
  AREA: 'border-line bg-white text-ink',
};

/**
 * Danh sách chỗ bấm được bên dưới sơ đồ, cho màn hình nhỏ: chấm ghế trên ảnh thu nhỏ quá bé để bấm.
 * Màn hình lớn bấm trực tiếp trên sơ đồ.
 */
function SpotList({
  rooms,
  seats,
  roomState,
  seatState,
  selectedRoomId,
  selectedSeatId,
  onSelectRoom,
  onSelectSeat,
}: {
  rooms: Room[];
  seats: Seat[];
  roomState: (room: Room) => MapState;
  seatState: (seat: Seat) => MapState;
  selectedRoomId: number | null;
  selectedSeatId: number | null;
  onSelectRoom: (room: Room) => void;
  onSelectSeat: (seat: Seat) => void;
}) {
  const roomItems = rooms.filter((r) => roomState(r) !== 'AREA' && roomState(r) !== 'UNAVAILABLE');
  if (roomItems.length === 0 && seats.length === 0) return null;
  return (
    <div className="space-y-3 lg:hidden">
      {roomItems.length > 0 && (
        <div className="grid gap-2 sm:grid-cols-2">
          {roomItems.map((room) => {
            const state = roomState(room);
            return (
              <button
                key={room.id}
                type="button"
                disabled={state !== 'AVAILABLE' && state !== 'VIEW'}
                aria-pressed={room.id === selectedRoomId}
                onClick={() => onSelectRoom(room)}
                className={cn('rounded-lg border px-3 py-2.5 text-left text-sm', SPOT_TONE[state], room.id === selectedRoomId && 'ring-2 ring-amber')}
              >
                <span className="font-semibold">{room.name}</span>
                <span className="block text-xs opacity-80">
                  {ROOM_TYPE_LABEL[room.type]} · {room.capacity} chỗ
                </span>
              </button>
            );
          })}
        </div>
      )}
      {seats.length > 0 && (
        <div className="grid grid-cols-5 gap-2 sm:grid-cols-7">
          {seats.map((seat) => {
            const state = seatState(seat);
            return (
              <button
                key={seat.id}
                type="button"
                disabled={state !== 'AVAILABLE'}
                aria-pressed={seat.id === selectedSeatId}
                aria-label={`Ghế ${seat.code}`}
                onClick={() => onSelectSeat(seat)}
                className={cn('h-11 rounded-lg border text-sm font-semibold', SPOT_TONE[state], seat.id === selectedSeatId && 'ring-2 ring-amber')}
              >
                {seat.code}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

function FloorInfo({ floor, note }: { floor: Floor; note: string }) {
  return (
    <Card>
      <CardHeader title={floor.name} description={floor.description ?? undefined} />
      <CardBody className="space-y-4 text-sm">
        <p className="text-ink">{note}</p>
        {floor.amenities.length > 0 && (
          <ul className="space-y-1.5 border-t border-line pt-4 text-muted">
            {floor.amenities.map((item) => (
              <li key={item} className="flex gap-2">
                <span aria-hidden="true" className="mt-2 size-1.5 shrink-0 rounded-full bg-teal" />
                {item}
              </li>
            ))}
          </ul>
        )}
      </CardBody>
    </Card>
  );
}

/** Phòng không đặt được theo đơn vị đang chọn: cho biết phòng bán theo gì và đổi nhanh. */
function RoomInfo({ room, unit, onUseUnit }: { room: Room; unit: PeriodUnit; onUseUnit: (unit: PeriodUnit) => void }) {
  const units = room.isWholeRentable ? floorUnits([room], []) : sellableUnits(room.prices);
  const hourly = room.prices.hour;
  return (
    <Card>
      <CardHeader title={room.name} description={`${ROOM_TYPE_LABEL[room.type]} · ${room.capacity} chỗ`} />
      <CardBody className="space-y-4 text-sm">
        <dl className="divide-y divide-line rounded-lg border border-line">
          {hourly !== null && (
            <div className="flex items-center justify-between px-3 py-2">
              <dt className="text-muted">Theo giờ</dt>
              <dd>
                <PriceTag amount={hourly} />
              </dd>
            </div>
          )}
          {sellableUnits(room.prices).map((u) => (
            <div key={u} className="flex items-center justify-between px-3 py-2">
              <dt className="text-muted">Theo {PERIOD_LABELS[u]}</dt>
              <dd>
                <PriceTag amount={priceFor(room.prices, u)} />
              </dd>
            </div>
          ))}
        </dl>
        {units.length > 0 ? (
          <>
            <p className="text-muted">Phòng này không cho thuê theo {PERIOD_LABELS[unit]}.</p>
            {units.map((u) => (
              <Button key={u} variant="secondary" className="w-full" onClick={() => onUseUnit(u)}>
                Thuê theo {UNIT_NAMES[u].toLowerCase()}
              </Button>
            ))}
          </>
        ) : (
          <p className="text-muted">Phòng này chưa mở cho thuê trực tuyến. Vui lòng gọi lễ tân để được tư vấn.</p>
        )}
      </CardBody>
    </Card>
  );
}

function NoPlan({ rooms }: { rooms: Room[] }) {
  return (
    <Card>
      <CardBody className="space-y-3">
        <p className="text-sm text-muted">Tầng này chưa có sơ đồ ảnh. Chọn phòng để xem sơ đồ ghế.</p>
        <ul className="grid gap-2 sm:grid-cols-2">
          {rooms.map((room) => (
            <li key={room.id}>
              <Link href={`/rooms/${room.id}`} className="block rounded-lg border border-line px-3 py-2.5 text-sm hover:border-navy/40">
                <span className="font-semibold text-navy">{room.name}</span>
                <span className="block text-xs text-muted">
                  {room.availableSeatCount}/{room.seatCount} ghế trống lúc này
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </CardBody>
    </Card>
  );
}
