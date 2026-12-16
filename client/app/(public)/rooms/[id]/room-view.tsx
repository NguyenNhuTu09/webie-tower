'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useParams, usePathname, useRouter, useSearchParams } from 'next/navigation';
import { BookingPanel, type BookingMode, type BookingSelection } from '@/components/booking/booking-panel';
import { PeriodControls } from '@/components/booking/period-controls';
import { SeatLegend, SeatMap, type SeatCell } from '@/components/booking/seat-map';
import {
  Badge,
  Card,
  CardBody,
  CardHeader,
  EmptyState,
  ErrorState,
  PriceTag,
  Skeleton,
  StatusBadge,
} from '@/components/ui';
import { ApiError, catalogApi, type PeriodUnit, type RoomDetail } from '@/lib/api';
import { cn } from '@/lib/cn';
import { MAX_PERIOD_COUNT, PERIOD_UNITS, sellableUnits, todayVn } from '@/lib/period';
import { queryKeys } from '@/lib/query-keys';
import { ROOM_STATUS, seatSlotState, statusView } from '@/lib/status';

type Mode = BookingMode;
type Selection = BookingSelection;


/** Đọc lựa chọn từ URL (?start=&unit=&count=&mode=&seat=), giá trị sai thì dùng mặc định. */
function readSelection(params: URLSearchParams, room: RoomDetail): Selection {
  const today = todayVn();
  const units = sellableUnits(room.prices, ...room.seats.map((s) => s.prices));
  const unitParam = params.get('unit') as PeriodUnit | null;
  const periodUnit = unitParam && PERIOD_UNITS.includes(unitParam) ? unitParam : (units[0] ?? 'DAY');
  const start = params.get('start');
  const count = Number(params.get('count'));
  const mode: Mode = params.get('mode') === 'room' && room.isWholeRentable ? 'room' : room.seats.length ? 'seat' : room.isWholeRentable ? 'room' : 'seat';
  return {
    startDate: start && /^\d{4}-\d{2}-\d{2}$/.test(start) && start >= today ? start : today,
    periodUnit,
    periodCount: Number.isInteger(count) && count >= 1 ? Math.min(count, MAX_PERIOD_COUNT[periodUnit]) : 1,
    mode,
    seatId: mode === 'seat' && params.get('seat') ? Number(params.get('seat')) : null,
  };
}

export function RoomView() {
  const params = useParams<{ id: string }>();
  const id = Number(params.id);
  const valid = Number.isInteger(id) && id > 0;
  const { data: room, isPending, isError, error, refetch } = useQuery({
    queryKey: queryKeys.rooms.detail(id),
    queryFn: ({ signal }) => catalogApi.getRoom(id, signal),
    enabled: valid,
  });

  if (!valid || (error instanceof ApiError && error.status === 404)) {
    return (
      <Page>
        <EmptyState
          title="Không tìm thấy phòng"
          description="Phòng không tồn tại hoặc tòa nhà đã ngừng hoạt động."
          action={
            <Link href="/buildings" className="text-sm font-semibold text-teal hover:underline">
              Về danh sách tòa nhà
            </Link>
          }
        />
      </Page>
    );
  }
  if (isPending) {
    return (
      <Page>
        <Skeleton className="h-10 w-1/3" />
        <Skeleton className="mt-6 h-96 w-full rounded-card" />
      </Page>
    );
  }
  if (isError) {
    return (
      <Page>
        <ErrorState message={error.message} onRetry={() => refetch()} />
      </Page>
    );
  }
  return <RoomBooking room={room} />;
}

function Page({ children }: { children: React.ReactNode }) {
  return <div className="mx-auto w-full max-w-7xl py-10 px-5 sm:px-8 lg:px-12">{children}</div>;
}

function RoomBooking({ room }: { room: RoomDetail }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const selection = readSelection(searchParams, room);
  const roomOpen = room.status === 'ACTIVE';

  function update(changes: Partial<Selection>) {
    const next = { ...selection, ...changes };
    const params = new URLSearchParams();
    params.set('start', next.startDate);
    params.set('unit', next.periodUnit);
    params.set('count', String(next.periodCount));
    if (next.mode === 'room') params.set('mode', 'room');
    if (next.mode === 'seat' && next.seatId) params.set('seat', String(next.seatId));
    router.replace(`${pathname}?${params}`, { scroll: false });
  }

  const period = { startDate: selection.startDate, periodUnit: selection.periodUnit, periodCount: selection.periodCount };
  const availability = useQuery({
    queryKey: queryKeys.rooms.availability(room.id, period),
    queryFn: ({ signal }) => catalogApi.getRoomAvailability(room.id, period, signal),
    placeholderData: keepPreviousData,
  });

  const seatsById = new Map(room.seats.map((s) => [s.id, s]));
  const cells: SeatCell[] = (availability.data?.seats ?? room.seats.map((s) => ({ ...s, occupancy: 'FREE' as const, available: false }))).map((seat) => ({
    id: seat.id,
    code: seat.code,
    posX: seat.posX,
    posY: seat.posY,
    state: availability.data ? seatSlotState(seat, roomOpen) : 'UNAVAILABLE',
  }));
  const freeCount = cells.filter((c) => c.state === 'AVAILABLE').length;
  const selectedCell = cells.find((c) => c.id === selection.seatId && c.state === 'AVAILABLE') ?? null;
  const selectedSeat = selectedCell ? seatsById.get(selectedCell.id) ?? null : null;
  const units = sellableUnits(room.prices, ...room.seats.map((s) => s.prices));

  return (
    <div className="mx-auto w-full max-w-7xl py-10 px-5 sm:px-8 lg:px-12">
      <nav className="mb-3 text-sm text-muted">
        <Link href="/buildings" className="hover:text-navy">
          Tòa nhà
        </Link>{' '}
        /{' '}
        <Link href={`/buildings/${room.building.id}?floor=${room.floor.id}`} className="hover:text-navy">
          {room.building.name} · {room.floor.name}
        </Link>
      </nav>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-navy sm:text-3xl">{room.name}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-muted">
            <span>Sức chứa {room.capacity} người</span>
            {room.isWholeRentable && <Badge>Thuê nguyên phòng</Badge>}
            {!roomOpen && <StatusBadge status={statusView(ROOM_STATUS, room.status)} />}
          </div>
        </div>
      </div>

      {!roomOpen && (
        <div className="mb-6 rounded-card border border-line bg-subtle px-4 py-3 text-sm text-muted">
          Phòng đang {statusView(ROOM_STATUS, room.status).label.toLowerCase()}, tạm thời không nhận đặt chỗ.
        </div>
      )}

      {roomOpen && room.isWholeRentable && room.prices.hour !== null && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-card border border-teal/30 bg-teal-50 px-4 py-3 text-sm">
          <span className="text-ink">
            Phòng này cho thuê theo giờ, <PriceTag amount={room.prices.hour} /> một giờ. Chọn khung giờ trên sơ đồ tầng.
          </span>
          <Link
            href={`/buildings/${room.building.id}/floors/${room.floor.id}?unit=HOUR&room=${room.id}${room.combines.length > 0 ? '&layout=hall' : ''}`}
            className="font-semibold text-teal hover:underline"
          >
            Chọn giờ
          </Link>
        </div>
      )}

      <PeriodControls
        className="mb-6"
        selection={selection}
        units={units}
        onChange={update}
        range={availability.data ? { startAt: availability.data.startAt, lastDay: availability.data.to } : null}
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <Card>
          <CardHeader
            title="Sơ đồ ghế"
            description={
              availability.isError
                ? undefined
                : availability.data
                  ? `${freeCount}/${cells.length} ghế trống trong kỳ đã chọn`
                  : 'Đang kiểm tra chỗ trống…'
            }
            actions={room.isWholeRentable && room.seats.length > 0 ? <ModeSwitch mode={selection.mode} onChange={(mode) => update({ mode, seatId: null })} /> : undefined}
          />
          <CardBody className={cn('space-y-4', availability.isFetching && 'opacity-70 transition-opacity')}>
            {availability.isError ? (
              <ErrorState message={availability.error.message} onRetry={() => availability.refetch()} />
            ) : cells.length === 0 ? (
              <EmptyState title="Phòng chưa có sơ đồ ghế" description={room.isWholeRentable ? 'Phòng này chỉ cho thuê nguyên phòng.' : undefined} />
            ) : (
              <>
                <SeatMap
                  rows={room.layout?.rows}
                  cols={room.layout?.cols}
                  seats={cells}
                  selectedId={selectedCell?.id}
                  disabled={selection.mode === 'room'}
                  onSelect={(cell) => update({ mode: 'seat', seatId: cell.id === selection.seatId ? null : cell.id })}
                />
                <SeatLegend />
              </>
            )}
          </CardBody>
        </Card>

        <BookingPanel
          room={room}
          selection={selection}
          seatCode={selectedSeat?.code ?? null}
          prices={selection.mode === 'room' ? room.prices : (selectedSeat?.prices ?? null)}
          wholeRoomAvailable={availability.data?.wholeRoomAvailable ?? false}
          checking={availability.isPending}
        />
      </div>
    </div>
  );
}

function ModeSwitch({ mode, onChange }: { mode: Mode; onChange: (mode: Mode) => void }) {
  const option = (value: Mode, label: string) => (
    <button
      type="button"
      aria-pressed={mode === value}
      onClick={() => onChange(value)}
      className={cn(
        'rounded-md px-3 py-1.5 text-sm font-medium transition-colors',
        mode === value ? 'bg-navy text-white' : 'text-navy hover:bg-navy-50',
      )}
    >
      {label}
    </button>
  );
  return (
    <div className="flex rounded-lg border border-line bg-white p-0.5">
      {option('seat', 'Một ghế')}
      {option('room', 'Nguyên phòng')}
    </div>
  );
}
