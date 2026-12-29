'use client';

import { keepPreviousData, useQueries, useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useParams, usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { BookingPanel, type BookingSelection } from '@/components/booking/booking-panel';
import { HourPicker } from '@/components/booking/hour-picker';
import { FloorMap, type MapState, type RoomPeople } from '@/components/plan/floor-map';
import { hasPeople } from '@/components/plan/floor-people';
import { PeopleBar } from '@/components/plan/people-bar';
import { PhotoGallery } from '@/components/plan/photo-gallery';
import { Button, CardBody, CardHeader, DateInput, EmptyState, ErrorState, Field, PriceTag, Segmented, Skeleton } from '@/components/ui';
import { ApiError, catalogApi, type Floor, type FloorPlanDetail, type PeriodUnit, type Prices, type Room, type RoomAvailability, type RoomHours, type Seat } from '@/lib/api';
import { UNIT_NAMES } from '@/lib/booking';
import { cn } from '@/lib/cn';
import { formatDate, PERIOD_LABELS } from '@/lib/format';
import { blockFree, HOURLY_SLOTS } from '@/lib/hours';
import { MAX_PERIOD_COUNT, PERIOD_UNITS, priceFor, sellableUnits, todayVn } from '@/lib/period';
import { PeopleClock } from '@/lib/people/clock';
import { orderPhotos, ROOM_TYPE_LABEL, SEAT_KIND_LABEL } from '@/lib/plan';
import { queryKeys } from '@/lib/query-keys';
import { seatSlotState } from '@/lib/status';
import { compactVnd, floorCode, roofFloorNumber, UNIT_SHORT } from '@/lib/tower';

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
  return (
    <div className="theme-night flex flex-1 flex-col bg-warm-white">
      <div className="mx-auto w-full max-w-7xl py-10 px-5 sm:px-8 lg:px-12">{children}</div>
    </div>
  );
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
  // Đồng hồ của người trên sơ đồ, dùng chung giữa sơ đồ và thanh tùy chọn bên dưới
  const [peopleClock] = useState(() => new PeopleClock());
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
  // Theo ngày trở lên: chỗ trống cả kỳ của từng phòng. Lịch từng giờ trong ngày của các phòng bán theo giờ luôn được tải:
  // chế độ theo giờ dùng để chọn giờ, các chế độ khác dùng để vẽ người trong phòng họp ở các giờ đã đặt.
  const checkRooms =
    floor.isBookable && !isHour ? rooms.filter((r) => r.status === 'ACTIVE' && (r.isWholeRentable || r.seatCount > 0)) : [];
  const hourRooms = floor.isBookable ? rooms.filter((r) => r.status === 'ACTIVE' && r.isWholeRentable && r.prices.hour !== null) : [];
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

  // Phòng có người trên sơ đồ trong ngày đang xem: phòng bán theo giờ theo các giờ đã đặt / đang giữ, còn lại theo trạng thái cả kỳ
  const roomPeople = (room: Room): RoomPeople[] => {
    const hours = hoursByRoom.get(room.id);
    if (hours) {
      const booked = hours.slots.filter((s) => s.state === 'BOOKED').map((s) => s.hour);
      const held = hours.slots.filter((s) => s.state === 'HELD').map((s) => s.hour);
      return [
        ...(booked.length ? [{ held: false, hours: booked }] : []),
        ...(held.length ? [{ held: true, hours: held }] : []),
      ];
    }
    const state = roomState(room);
    return state === 'BOOKED' || state === 'HELD' ? [{ held: state === 'HELD', hours: null }] : [];
  };

  const selectedSeat = selection.seatId ? (seats.find((s) => s.id === selection.seatId && seatState(s) === 'AVAILABLE') ?? null) : null;
  const selectedRoomCandidate = selection.roomId ? (roomById.get(selection.roomId) ?? null) : null;
  const selectedRoomState = selectedRoomCandidate ? roomState(selectedRoomCandidate) : null;
  const selectedRoom = selectedRoomState === 'AVAILABLE' || selectedRoomState === 'VIEW' ? selectedRoomCandidate : null;
  const freeSeats = seats.filter((s) => seatState(s) === 'AVAILABLE').length;
  const freeRooms = rooms.filter((r) => roomState(r) === 'AVAILABLE').length;

  const isRoof = roofFloorNumber(floors) === floor.floorNumber;
  const code = floorCode(floor.floorNumber, isRoof);
  const spotNoun = seats.length > 0 ? 'chỗ' : 'phòng';
  const bookableRooms = rooms.filter((r) => r.isWholeRentable && r.status === 'ACTIVE');
  const freeCount = seats.length > 0 ? freeSeats : freeRooms;
  const totalCount = seats.length > 0 ? seats.length : bookableRooms.length;
  const dayText = isoToVn(selection.startDate);
  const statusText =
    isHour || !firstRange || isoToVn(firstRange.to) === dayText ? `ngày ${dayText}` : `${formatDate(firstRange.startAt)} – ${isoToVn(firstRange.to)}`;
  const amenities = floor.amenities;

  const hint = checking
    ? 'Đang kiểm tra chỗ trống…'
    : isHour
      ? freeRooms > 0
        ? `${freeRooms} phòng còn giờ trống trong ngày đã chọn. Bấm vào phòng màu xanh trên sơ đồ để chọn giờ.`
        : 'Không còn giờ trống trong ngày đã chọn. Thử ngày khác.'
      : freeSeats + freeRooms > 0
        ? `Bấm vào ${seats.length > 0 ? 'một ghế' : 'một phòng'} màu xanh trên sơ đồ để xem giá và giữ chỗ.`
        : `Không còn chỗ trống theo ${PERIOD_LABELS[selection.periodUnit]} trong kỳ đã chọn. Thử đổi ngày hoặc kỳ thuê.`;

  // Thẻ "Đang chọn" và khối tạm tính bên phải.
  let chosen: React.ReactNode;
  let quote: React.ReactNode = null;
  if (!floor.isBookable) {
    chosen = <FloorInfo note="Tầng tiện ích, chỉ để xem. Không đặt chỗ ở tầng này." amenities={amenities} />;
  } else if (selectedSeat) {
    const room = roomById.get(selectedSeat.roomId)!;
    const number = selectedSeat.code.split('-').pop();
    chosen = (
      <ChosenCard
        title={`${SEAT_KIND_LABEL[selectedSeat.kind]} ${number}`}
        stats={[
          { value: '1', label: 'Chỗ ngồi' },
          { value: SEAT_KIND_LABEL[selectedSeat.kind], label: 'Vị trí' },
          priceStat(selectedSeat.prices, selection.periodUnit),
        ]}
        chips={amenities}
        onClear={() => update({ seatId: null })}
      />
    );
    quote = (
      <BookingPanel
        variant="plain"
        room={room}
        selection={{ ...period, mode: 'seat', seatId: selectedSeat.id }}
        seatCode={selectedSeat.code}
        prices={selectedSeat.prices}
        wholeRoomAvailable={false}
        checking={checking}
      />
    );
  } else if (selectedRoom && selectedRoomState === 'AVAILABLE') {
    chosen = (
      <ChosenCard
        title={selectedRoom.name}
        stats={[
          { value: String(selectedRoom.capacity), label: 'Chỗ ngồi' },
          { value: ROOM_TYPE_LABEL[selectedRoom.type], label: 'Loại' },
          priceStat(selectedRoom.prices, selection.periodUnit),
        ]}
        chips={amenities}
        onClear={() => update({ roomId: null, ...(hall && layout === 'hall' ? { layout: 'rooms' as const } : {}) })}
      />
    );
    if (isHour) {
      const hours = hoursByRoom.get(selectedRoom.id);
      const block = selection.startHour !== null ? { start: selection.startHour, count: selection.periodCount } : null;
      const isFree = (hour: number) => hours?.slots.find((s) => s.hour === hour)?.available ?? false;
      quote = (
        <BookingPanel
          variant="plain"
          room={selectedRoom}
          selection={{ ...period, mode: 'room', seatId: null, startHour: selection.startHour }}
          seatCode={null}
          prices={selectedRoom.prices}
          wholeRoomAvailable={block === null || blockFree(block, isFree)}
          checking={checking}
        >
          <HourPicker
            hours={hours}
            loading={checking}
            value={block}
            onChange={(next) => update({ startHour: next?.start ?? null, periodCount: next?.count ?? 1 })}
          />
        </BookingPanel>
      );
    } else {
      quote = (
        <BookingPanel
          variant="plain"
          room={selectedRoom}
          selection={{ ...period, mode: 'room', seatId: null }}
          seatCode={null}
          prices={selectedRoom.prices}
          wholeRoomAvailable
          checking={checking}
        />
      );
    }
  } else if (selectedRoom) {
    chosen = <RoomInfo room={selectedRoom} unit={selection.periodUnit} onUseUnit={(periodUnit) => update({ periodUnit, periodCount: 1, startHour: null })} />;
  } else {
    chosen = <FloorInfo title="Chưa chọn chỗ" note={hint} amenities={amenities} />;
  }

  return (
    <div className="theme-night dusk-glow flex flex-1 flex-col bg-warm-white">
      <FloorBar floors={floors} current={floor.id} buildingId={building.id} roof={roofFloorNumber(floors)} query={periodQuery(selection)} />

      <div className="grid flex-1 lg:grid-cols-[minmax(0,1fr)_24rem] xl:grid-cols-[minmax(0,1fr)_27rem]">
        <section className="min-w-0 px-5 py-6 sm:px-8 lg:pt-8 lg:pr-8 lg:pb-10 lg:pl-12">
          <header className="mb-5 flex flex-wrap items-baseline gap-x-4 gap-y-1">
            <h1 className="text-2xl font-semibold text-navy sm:text-3xl">
              {floorTitle(code, floor.floorNumber, isRoof)} · {floor.name}
            </h1>
            {floor.description && <p className="text-sm text-muted">{floor.description}</p>}
          </header>

          {hall && floor.plan && (
            <LayoutToggle
              className="mb-4"
              value={layout}
              partCount={hall.combines.length}
              hallCapacity={hall.capacity}
              onChange={(next) => update({ layout: next, roomId: next === 'hall' ? hall.id : null, seatId: null })}
            />
          )}

          {floor.plan ? (
            <div key={layout} className={cn(enter === 'down' ? 'floor-enter-down' : 'floor-enter-up')}>
              <div className="rounded-card bg-[radial-gradient(ellipse_at_50%_40%,#1f3c69_0%,#14264a_45%,#0b1120_100%)] p-3 sm:p-6 lg:p-8">
                <FloorMap
                  plan={floor.plan}
                  image={layout === 'hall' ? hall?.planImage : null}
                  rooms={rooms}
                  seats={seats}
                  roomState={roomState}
                  seatState={seatState}
                  roomPeople={roomPeople}
                  peopleDate={selection.startDate}
                  peopleClock={peopleClock}
                  selectedRoomId={selectedRoom?.id ?? null}
                  selectedSeatId={selectedSeat?.id ?? null}
                  onSelectRoom={(room) => update({ roomId: room.id === selection.roomId ? null : room.id, seatId: null })}
                  onSelectSeat={(seat) => update({ seatId: seat.id === selection.seatId ? null : seat.id, roomId: null })}
                  alt={`Sơ đồ ${floor.name}, ${building.name}`}
                  className={cn('mx-auto max-w-5xl', checking && 'opacity-90')}
                />
              </div>
              {hasPeople(layout === 'hall' ? hall?.planImage?.image : floor.plan.image) && <PeopleBar clock={peopleClock} place={floor.name} className="mt-3" />}
              {floor.isBookable && <MapLegend status={statusText} />}
            </div>
          ) : (
            <>
              <GridPlan
                rooms={rooms}
                seats={seats}
                roomState={roomState}
                seatState={seatState}
                selectedRoomId={selectedRoom?.id ?? null}
                selectedSeatId={selectedSeat?.id ?? null}
                onSelectRoom={(room) => update({ roomId: room.id === selection.roomId ? null : room.id, seatId: null })}
                onSelectSeat={(seat) => update({ seatId: seat.id === selection.seatId ? null : seat.id, roomId: null })}
                className={cn(checking && 'opacity-90')}
              />
              {floor.isBookable && <MapLegend status={statusText} />}
            </>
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
        </section>

        <aside aria-label="Đặt chỗ" className="border-y border-line bg-subtle/40 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:border-y-0 lg:border-l">
          <div className="space-y-5 px-5 py-6 sm:px-8 lg:sticky lg:top-[7.75rem] lg:max-h-[calc(100dvh-7.75rem)] lg:overflow-y-auto lg:py-8">
            <div>
              <p className="text-xs font-semibold tracking-[0.18em] text-muted uppercase">
                {floorTitle(code, floor.floorNumber, isRoof)} ·{' '}
                <Link href={`/buildings/${building.id}`} className="hover:text-navy">
                  {building.name}
                </Link>
              </p>
              <h2 className="mt-2 font-display text-2xl font-semibold text-navy">{floor.name}</h2>
              {floor.isBookable && totalCount > 0 && (
                <p className="mt-1 text-sm text-muted">
                  {checking ? '…' : `${freeCount}/${totalCount} ${spotNoun} trống`} · {statusText}
                </p>
              )}
            </div>

            {floor.isBookable && (
              <Field label="Ngày bắt đầu">
                {(props) => <DateInput {...props} min={todayVn()} value={selection.startDate} onValueChange={(startDate) => update({ startDate })} />}
              </Field>
            )}

            {chosen}

            {floor.isBookable && units.length > 0 && (
              <PeriodPicker
                units={units}
                unit={selection.periodUnit}
                count={selection.periodCount}
                onUnit={(unit) => update({ periodUnit: unit, periodCount: Math.min(selection.periodCount, MAX_PERIOD_COUNT[unit]) })}
                onCount={(periodCount) => update({ periodCount })}
              />
            )}

            {quote}
          </div>
        </aside>

        {/* Ảnh phối cảnh: dưới sơ đồ ở màn hình lớn, dưới khung đặt chỗ ở điện thoại. */}
        <PhotoGallery
          className="min-w-0 px-5 pt-6 pb-10 sm:px-8 lg:col-start-1 lg:pt-0 lg:pr-8 lg:pl-12"
          title="Ảnh phối cảnh"
          photos={orderPhotos(floor.photos ?? [], layout === 'hall')}
        />
      </div>
    </div>
  );
}

/** "Tầng 03", "Sân thượng", "Hầm B1" */
function floorTitle(code: string, floorNumber: number, isRoof: boolean): string {
  if (isRoof) return 'Sân thượng';
  if (floorNumber < 0) return `Hầm ${code}`;
  return `Tầng ${code}`;
}

/** "2026-12-16" -> "16/12/2026" */
function isoToVn(isoDate: string): string {
  const [y, m, d] = isoDate.split('-');
  return `${d}/${m}/${y}`;
}

function priceStat(prices: Prices, unit: PeriodUnit): { value: string; label: string } {
  const amount = priceFor(prices, unit);
  return amount === null ? { value: '—', label: `Không bán theo ${PERIOD_LABELS[unit]}` } : { value: compactVnd(amount), label: `/ ${UNIT_SHORT[unit]}` };
}

/** Thẻ "Đang chọn": tên chỗ, ba số liệu có vạch amber bên trái và các tiện ích của tầng. */
function ChosenCard({
  title,
  stats,
  chips,
  onClear,
}: {
  title: string;
  stats: { value: string; label: string }[];
  chips: string[];
  onClear: () => void;
}) {
  return (
    <div className="rounded-card bg-white p-5 shadow-card ring-1 ring-ink/[0.06]">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-semibold tracking-[0.18em] text-muted uppercase">Đang chọn</p>
        <button type="button" onClick={onClear} className="text-xs font-medium text-muted hover:text-navy">
          Bỏ chọn
        </button>
      </div>
      <p className="mt-2 font-display text-2xl font-semibold text-navy">{title}</p>
      <dl className="mt-4 grid grid-cols-3 gap-3">
        {stats.map((stat) => (
          <div key={stat.label} className="border-l-2 border-amber pl-3">
            <dt className="sr-only">{stat.label}</dt>
            <dd className="font-semibold leading-snug text-ink">{stat.value}</dd>
            <dd className="mt-0.5 text-xs text-muted">{stat.label}</dd>
          </div>
        ))}
      </dl>
      {chips.length > 0 && <Chips items={chips} className="mt-4" />}
    </div>
  );
}

function Chips({ items, className }: { items: string[]; className?: string }) {
  return (
    <ul className={cn('flex flex-wrap gap-2', className)}>
      {items.map((item) => (
        <li key={item} className="rounded-full bg-subtle px-3 py-1 text-xs text-muted ring-1 ring-ink/[0.06]">
          {item}
        </li>
      ))}
    </ul>
  );
}

/** Kỳ thuê dạng nút gạt (Theo ngày / Theo tháng…) và số kỳ. */
function PeriodPicker({
  units,
  unit,
  count,
  onUnit,
  onCount,
}: {
  units: PeriodUnit[];
  unit: PeriodUnit;
  count: number;
  onUnit: (unit: PeriodUnit) => void;
  onCount: (count: number) => void;
}) {
  const max = MAX_PERIOD_COUNT[unit];
  return (
    <div className="space-y-3">
      <div role="radiogroup" aria-label="Thuê theo" className="flex gap-1 rounded-control bg-white p-1 ring-1 ring-ink/[0.06]">
        {units.map((u) => {
          const active = u === unit;
          return (
            <button
              key={u}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => !active && onUnit(u)}
              className={cn(
                'flex-1 rounded-[0.5rem] px-2 py-2 text-sm font-semibold whitespace-nowrap transition-colors',
                active ? 'bg-amber text-ink shadow-card' : 'text-muted hover:text-navy',
              )}
            >
              {/* Bốn lựa chọn trở lên (ngày / tuần / tháng / năm) thì bỏ chữ "Theo" cho vừa một hàng. */}
              {units.length > 3 ? UNIT_NAMES[u] : `Theo ${PERIOD_LABELS[u]}`}
            </button>
          );
        })}
      </div>
      {unit === 'HOUR' ? (
        <p className="text-xs text-muted">Mở cửa 08:00–12:00 và 13:00–21:00. Chọn phòng trên sơ đồ rồi chọn khung giờ.</p>
      ) : (
        <div className="flex items-center justify-between gap-3">
          <span className="text-sm text-muted">Số {PERIOD_LABELS[unit]}</span>
          <div className="flex items-center gap-1 rounded-control bg-white p-1 ring-1 ring-ink/[0.06]">
            <button
              type="button"
              aria-label={`Bớt một ${PERIOD_LABELS[unit]}`}
              disabled={count <= 1}
              onClick={() => onCount(count - 1)}
              className="size-8 rounded-[0.5rem] text-lg text-navy hover:bg-subtle disabled:opacity-40"
            >
              −
            </button>
            <span className="w-8 text-center font-semibold text-ink tabular-nums">{count}</span>
            <button
              type="button"
              aria-label={`Thêm một ${PERIOD_LABELS[unit]}`}
              disabled={count >= max}
              onClick={() => onCount(count + 1)}
              className="size-8 rounded-[0.5rem] text-lg text-navy hover:bg-subtle disabled:opacity-40"
            >
              +
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/** Tầng có hội trường gộp: chọn thuê từng phòng họp hay cả sàn làm hội nghị (đổi ảnh và danh sách phòng). */
function LayoutToggle({
  value,
  partCount,
  hallCapacity,
  onChange,
  className,
}: {
  className?: string;
  value: Layout;
  partCount: number;
  hallCapacity: number;
  onChange: (layout: Layout) => void;
}) {
  return (
    <Segmented
      className={className}
      label="Bố trí tầng"
      value={value}
      onChange={onChange}
      options={[
        { value: 'rooms', label: `${partCount} phòng họp`, hint: 'Thuê từng phòng riêng' },
        { value: 'hall', label: 'Hội nghị toàn sàn', hint: `Gộp cả sàn, ${hallCapacity} chỗ` },
      ]}
    />
  );
}

/** Hàng chọn tầng nằm ngang dưới header: tầng cao bên trái, giữ nguyên kỳ thuê khi đổi tầng. */
function FloorBar({
  floors,
  current,
  buildingId,
  roof,
  query,
}: {
  floors: Floor[];
  current: number;
  buildingId: number;
  roof: number | null;
  query: URLSearchParams;
}) {
  const activeRef = useRef<HTMLAnchorElement>(null);
  // Đưa tầng đang xem vào giữa hàng cuộn.
  useEffect(() => {
    activeRef.current?.scrollIntoView({ block: 'nearest', inline: 'center' });
  }, [current]);
  const index = floors.findIndex((f) => f.id === current);
  const hrefOf = (f: Floor) => `/buildings/${buildingId}/floors/${f.id}?${query}`;
  // Danh sách xếp tầng cao bên trái: mũi tên trái lên tầng trên, mũi tên phải xuống tầng dưới.
  const above = index > 0 ? floors[index - 1] : null;
  const below = index >= 0 && index < floors.length - 1 ? floors[index + 1] : null;
  return (
    <nav aria-label="Chọn tầng" className="sticky top-16 z-20 flex items-center gap-2 border-b border-line bg-warm-white/90 px-3 backdrop-blur sm:px-6 lg:px-10">
      <StepArrow floor={above} href={above && hrefOf(above)} dir="prev" />
      <ol className="flex min-w-0 flex-1 gap-2 overflow-x-auto px-1 py-3 [scrollbar-width:none]">
        {floors.map((f) => {
          const active = f.id === current;
          const code = floorCode(f.floorNumber, f.floorNumber === roof);
          return (
            <li key={f.id} className="shrink-0">
              <Link
                href={hrefOf(f)}
                ref={active ? activeRef : undefined}
                aria-current={active ? 'page' : undefined}
                scroll={false}
                className={cn(
                  'flex items-center gap-2 rounded-full py-1.5 pr-4 pl-1.5 text-sm whitespace-nowrap transition-colors',
                  active ? 'bg-amber font-semibold text-ink shadow-card' : 'text-muted ring-1 ring-line hover:text-navy hover:ring-navy-200',
                )}
              >
                <span
                  className={cn(
                    'grid h-7 min-w-9 place-items-center rounded-full px-2 text-xs font-bold tabular-nums',
                    active ? 'bg-ink text-amber' : 'bg-navy-100 text-navy',
                  )}
                >
                  {/^\d/.test(code) ? `F${code}` : code}
                </span>
                <span>{f.name}</span>
                {f.isBookable && f.seatCount > 0 && !active && <span className="text-xs font-medium text-teal">{f.availableSeatCount} trống</span>}
              </Link>
            </li>
          );
        })}
      </ol>
      <StepArrow floor={below} href={below && hrefOf(below)} dir="next" />
    </nav>
  );
}

/** Nút mũi tên ở hai đầu hàng chọn tầng: sang tầng kế bên, mờ đi khi đã ở tầng cao / thấp nhất. */
function StepArrow({ floor, href, dir }: { floor: Floor | null; href: string | null; dir: 'prev' | 'next' }) {
  const label = floor ? `${dir === 'prev' ? 'Lên' : 'Xuống'} ${floor.name}` : dir === 'prev' ? 'Đang ở tầng cao nhất' : 'Đang ở tầng thấp nhất';
  const icon = (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="size-4" aria-hidden="true">
      <path d={dir === 'prev' ? 'M12.5 4.5 7 10l5.5 5.5' : 'M7.5 4.5 13 10l-5.5 5.5'} />
    </svg>
  );
  const base = 'grid size-9 shrink-0 place-items-center rounded-full ring-1 ring-line transition-colors';
  if (!floor || !href) {
    return (
      <span aria-disabled="true" title={label} className={cn(base, 'text-muted opacity-40')}>
        {icon}
      </span>
    );
  }
  return (
    <Link href={href} scroll={false} aria-label={label} title={label} className={cn(base, 'text-white/85 hover:bg-amber hover:text-ink hover:ring-amber')}>
      {icon}
    </Link>
  );
}

function MapLegend({ status }: { status: string | null }) {
  const item = (className: string, label: string) => (
    <span className="flex items-center gap-1.5">
      <span className={cn('size-2.5 rounded-full', className)} />
      {label}
    </span>
  );
  return (
    <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted">
      {item('bg-teal', 'Còn trống')}
      {item('bg-amber', 'Giữ chỗ')}
      {item('bg-slate-400', 'Đã đặt')}
      {item('bg-slate-600', 'Không khả dụng')}
      {item('bg-white ring-2 ring-amber', 'Đang chọn')}
      {status && <span>· Trạng thái {status}</span>}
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

function FloorInfo({ title, note, amenities }: { title?: string; note: string; amenities: string[] }) {
  return (
    <div className="rounded-card bg-white p-5 shadow-card ring-1 ring-ink/[0.06]">
      {title && <p className="text-xs font-semibold tracking-[0.18em] text-muted uppercase">{title}</p>}
      <p className={cn('text-sm text-ink', title && 'mt-2')}>{note}</p>
      {amenities.length > 0 && <Chips items={amenities} className="mt-4" />}
    </div>
  );
}

/** Phòng không đặt được theo đơn vị đang chọn: cho biết phòng bán theo gì và đổi nhanh. */
function RoomInfo({ room, unit, onUseUnit }: { room: Room; unit: PeriodUnit; onUseUnit: (unit: PeriodUnit) => void }) {
  const units = room.isWholeRentable ? floorUnits([room], []) : sellableUnits(room.prices);
  const hourly = room.prices.hour;
  return (
    <div className="rounded-card bg-white shadow-card ring-1 ring-ink/[0.06]">
      <CardHeader title={room.name} description={`${ROOM_TYPE_LABEL[room.type]} · ${room.capacity} chỗ`} />
      <CardBody className="space-y-4 text-sm">
        <dl className="divide-y divide-line rounded-control border border-line">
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
    </div>
  );
}

/**
 * Tầng chưa có ảnh sơ đồ: mỗi phòng một khung trên cùng nền tối như sơ đồ ảnh, ghế xếp theo lưới (posX/posY),
 * cùng màu trạng thái và cùng khung đặt chỗ bên phải. Phòng thuê nguyên phòng có nút chọn cả phòng.
 */
function GridPlan({
  rooms,
  seats,
  roomState,
  seatState,
  selectedRoomId,
  selectedSeatId,
  onSelectRoom,
  onSelectSeat,
  className,
}: {
  rooms: Room[];
  seats: Seat[];
  roomState: (room: Room) => MapState;
  seatState: (seat: Seat) => MapState;
  selectedRoomId: number | null;
  selectedSeatId: number | null;
  onSelectRoom: (room: Room) => void;
  onSelectSeat: (seat: Seat) => void;
  className?: string;
}) {
  if (rooms.length === 0) {
    return <EmptyState title="Tầng chưa có phòng" description="Tầng này chưa mở phòng nào để đặt chỗ." />;
  }
  return (
    <div className={cn('space-y-4 rounded-card bg-[radial-gradient(ellipse_at_50%_40%,#1f3c69_0%,#14264a_45%,#0b1120_100%)] p-3 sm:p-6 lg:p-8', className)}>
      {rooms.map((room) => {
        const roomSeats = seats.filter((s) => s.roomId === room.id);
        const state = roomState(room);
        const selected = room.id === selectedRoomId;
        const free = roomSeats.filter((s) => seatState(s) === 'AVAILABLE').length;
        const cols = Math.max(room.layout?.cols ?? 0, ...roomSeats.map((s) => s.posX + 1), 1);
        const rows = Math.max(room.layout?.rows ?? 0, ...roomSeats.map((s) => s.posY + 1), 1);
        const byPos = new Map(roomSeats.map((s) => [`${s.posX}:${s.posY}`, s]));
        return (
          <section key={room.id} aria-label={room.name} className="rounded-card bg-[#0b1120]/55 p-4 ring-1 ring-white/10 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-semibold text-white">{room.name}</h3>
                <p className="text-xs text-white/65">
                  {ROOM_TYPE_LABEL[room.type]} · {room.capacity} chỗ
                  {roomSeats.length > 0 && ` · ${free}/${roomSeats.length} ghế trống`}
                </p>
              </div>
              {room.isWholeRentable && (
                <button
                  type="button"
                  disabled={state !== 'AVAILABLE' && state !== 'VIEW'}
                  aria-pressed={selected}
                  onClick={() => onSelectRoom(room)}
                  className={cn(
                    'rounded-full border px-4 py-1.5 text-sm font-semibold transition-colors disabled:cursor-not-allowed',
                    selected ? 'border-amber bg-amber text-[#0b1120]' : GRID_TONE[state],
                  )}
                >
                  {selected ? 'Đang chọn nguyên phòng' : 'Thuê nguyên phòng'}
                </button>
              )}
            </div>
            {roomSeats.length > 0 && (
              <div className="mt-4 overflow-x-auto pb-1">
                <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${cols}, minmax(2.75rem, 4.5rem))` }}>
                  {Array.from({ length: rows * cols }, (_, index) => {
                    const seat = byPos.get(`${index % cols}:${Math.floor(index / cols)}`);
                    if (!seat) return <div key={index} aria-hidden="true" className="aspect-square rounded-lg border border-dashed border-white/10" />;
                    const seatSelected = seat.id === selectedSeatId;
                    const cellState = selected ? 'UNAVAILABLE' : seatState(seat);
                    return (
                      <button
                        key={seat.id}
                        type="button"
                        disabled={cellState !== 'AVAILABLE'}
                        aria-pressed={seatSelected}
                        aria-label={`Ghế ${seat.code}`}
                        title={seat.code}
                        onClick={() => onSelectSeat(seat)}
                        className={cn(
                          'grid aspect-square place-items-center rounded-lg border text-xs font-bold tabular-nums transition-colors disabled:cursor-not-allowed',
                          seatSelected ? 'border-white bg-amber text-[#0b1120] ring-2 ring-amber' : GRID_TONE[cellState],
                        )}
                      >
                        {seat.code}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}

/** Màu ô trên nền tối, khớp chấm ghế của sơ đồ ảnh (Trống teal, Giữ chỗ amber, Đã đặt xám, Không khả dụng tối). */
const GRID_TONE: Record<MapState, string> = {
  AVAILABLE: 'border-[#3cc4b2] bg-[#3cc4b2]/20 text-[#d5fbf5] hover:bg-[#3cc4b2]/40 cursor-pointer',
  HELD: 'border-amber bg-amber text-[#0b1120]',
  BOOKED: 'border-slate-300/60 bg-slate-400/70 text-white',
  UNAVAILABLE: 'border-slate-500/60 bg-slate-700/70 text-slate-400',
  VIEW: 'border-white/50 bg-white/10 text-white hover:bg-white/20 cursor-pointer',
  AREA: 'border-white/25 bg-transparent text-white/70',
};

