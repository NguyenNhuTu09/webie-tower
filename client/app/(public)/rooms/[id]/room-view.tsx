'use client';

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useParams, usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/components/auth/auth-provider';
import { SeatLegend, SeatMap, type SeatCell } from '@/components/booking/seat-map';
import {
  Badge,
  Button,
  buttonClass,
  Card,
  CardBody,
  CardHeader,
  DateInput,
  EmptyState,
  ErrorState,
  Field,
  Input,
  PriceTag,
  Select,
  Skeleton,
  StatusBadge,
  useToast,
} from '@/components/ui';
import { ApiError, bookingsApi, catalogApi, type PeriodUnit, type Prices, type RoomDetail } from '@/lib/api';
import { cn } from '@/lib/cn';
import { formatDate, formatVnd, PERIOD_LABELS } from '@/lib/format';
import { estimateTotal, MAX_PERIOD_COUNT, PERIOD_UNITS, priceFor, sellableUnits, todayVn } from '@/lib/period';
import { queryKeys } from '@/lib/query-keys';
import { UNIT_NAMES } from '@/lib/booking';
import { ROOM_STATUS, seatSlotState, statusView } from '@/lib/status';

type Mode = 'seat' | 'room';

interface Selection {
  startDate: string;
  periodUnit: PeriodUnit;
  periodCount: number;
  mode: Mode;
  seatId: number | null;
}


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

      <Card className="mb-6">
        <CardBody className="grid gap-4 sm:grid-cols-[1fr_1fr_8rem] lg:grid-cols-[14rem_14rem_8rem_1fr] lg:items-end">
          <Field label="Ngày bắt đầu">
            {(props) => (
              <DateInput
                {...props}
                min={todayVn()}
                value={selection.startDate}
                onValueChange={(startDate) => update({ startDate })}
              />
            )}
          </Field>
          <Field label="Thuê theo">
            {(props) => (
              <Select
                {...props}
                value={selection.periodUnit}
                onChange={(event) => {
                  const unit = event.target.value as PeriodUnit;
                  update({ periodUnit: unit, periodCount: Math.min(selection.periodCount, MAX_PERIOD_COUNT[unit]) });
                }}
              >
                {(units.length ? units : PERIOD_UNITS).map((unit) => (
                  <option key={unit} value={unit}>
                    {UNIT_NAMES[unit]}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Field label={`Số ${PERIOD_LABELS[selection.periodUnit]}`}>
            {(props) => (
              <Input
                {...props}
                type="number"
                min={1}
                max={MAX_PERIOD_COUNT[selection.periodUnit]}
                value={selection.periodCount}
                onChange={(event) => {
                  const value = Number(event.target.value);
                  if (Number.isInteger(value) && value >= 1) update({ periodCount: Math.min(value, MAX_PERIOD_COUNT[selection.periodUnit]) });
                }}
              />
            )}
          </Field>
          <p className="text-sm text-muted sm:col-span-3 lg:col-span-1 lg:pb-2.5">
            {availability.data ? (
              <>
                Từ <strong className="text-ink">{formatDate(availability.data.startAt)}</strong> đến hết{' '}
                <strong className="text-ink">{formatLastDay(availability.data.to)}</strong>
              </>
            ) : (
              ' '
            )}
          </p>
        </CardBody>
      </Card>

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

/** "2027-01-09" (ngày cuối, giờ Việt Nam) -> "09/01/2027" */
function formatLastDay(isoDate: string): string {
  const [y, m, d] = isoDate.split('-');
  return `${d}/${m}/${y}`;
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

function BookingPanel({
  room,
  selection,
  seatCode,
  prices,
  wholeRoomAvailable,
  checking,
}: {
  room: RoomDetail;
  selection: Selection;
  seatCode: string | null;
  prices: Prices | null;
  wholeRoomAvailable: boolean;
  checking: boolean;
}) {
  const { status, user } = useAuth();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();
  const toast = useToast();
  const queryClient = useQueryClient();
  const isRoom = selection.mode === 'room';
  const total = prices ? estimateTotal(prices, selection.periodUnit, selection.periodCount) : null;
  const ready = !checking && prices !== null && total !== null && (isRoom ? wholeRoomAvailable : seatCode !== null);
  const isTenant = status === 'authenticated' && user?.role === 'USER';

  const request: bookingsApi.BookingRequest | null = ready
    ? {
        bookingType: isRoom ? 'ROOM' : 'SEAT',
        roomId: room.id,
        ...(isRoom ? {} : { seatId: selection.seatId ?? undefined }),
        startDate: selection.startDate,
        periodUnit: selection.periodUnit,
        periodCount: selection.periodCount,
      }
    : null;

  // Giá chính thức do backend tính (khách đã đăng nhập mới cần, để nút Đặt chỗ hiện đúng số tiền sẽ trả).
  const quote = useQuery({
    queryKey: queryKeys.bookings.quote(request ?? ({} as bookingsApi.BookingRequest)),
    queryFn: ({ signal }) => bookingsApi.quote(request!, signal),
    enabled: isTenant && request !== null,
    staleTime: 0,
  });

  const create = useMutation({
    mutationFn: (body: bookingsApi.BookingRequest) => bookingsApi.createBooking(body),
    onSuccess: (booking) => {
      void queryClient.invalidateQueries({ queryKey: ['rooms'] });
      void queryClient.invalidateQueries({ queryKey: queryKeys.bookings.all });
      toast.success('Đã giữ chỗ. Vui lòng thanh toán trước khi hết hạn giữ chỗ.');
      router.push(`/my/bookings/${booking.id}`);
    },
    onError: (error) => {
      toast.error(error.message);
      // Chỗ vừa bị người khác lấy: tải lại sơ đồ để thấy ngay.
      if (error instanceof ApiError && error.status === 409) void queryClient.invalidateQueries({ queryKey: ['rooms'] });
    },
  });
  const officialTotal = quote.data?.available ? quote.data.payableAmount : null;
  const deposit = quote.data?.available ? quote.data.depositAmount : 0;
  const quoteUnavailable = quote.data !== undefined && !quote.data.available;

  let action: React.ReactNode;
  if (status === 'anonymous') {
    const next = `${pathname}?${searchParams}`;
    action = (
      <Link href={`/login?next=${encodeURIComponent(next)}`} className={buttonClass({ size: 'lg', className: 'w-full' })}>
        Đăng nhập để đặt chỗ
      </Link>
    );
  } else if (user && user.role !== 'USER') {
    action = <p className="text-sm text-muted">Tài khoản quản lý không đặt chỗ. Dùng tài khoản khách thuê để đặt.</p>;
  } else {
    action = (
      <div className="space-y-2">
        {quoteUnavailable && <p className="text-sm text-amber-deep">Chỗ này vừa có người đặt. Chọn chỗ hoặc kỳ thuê khác.</p>}
        {quote.isError && <p className="text-sm text-danger">{quote.error.message}</p>}
        <Button
          size="lg"
          className="w-full"
          disabled={!request || quoteUnavailable || quote.isError || create.isPending}
          loading={create.isPending}
          onClick={() => request && create.mutate(request)}
        >
          {officialTotal !== null ? `Giữ chỗ · ${formatVnd(officialTotal)}` : 'Giữ chỗ'}
        </Button>
        <p className="text-xs text-muted">Chỗ được giữ trong ít phút để bạn thanh toán. Tối đa 3 chỗ đang giữ cùng lúc.</p>
      </div>
    );
  }

  return (
    <Card className="h-fit lg:sticky lg:top-24">
      <CardHeader title={isRoom ? 'Thuê nguyên phòng' : seatCode ? `Ghế ${seatCode}` : 'Chọn một ghế trống'} />
      <CardBody className="space-y-5">
        {isRoom && !checking && !wholeRoomAvailable && (
          <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-deep">Phòng đã có người đặt trong kỳ này. Thử đổi ngày hoặc thuê từng ghế.</p>
        )}
        {!isRoom && !seatCode && <p className="text-sm text-muted">Bấm vào một ô màu xanh trên sơ đồ để xem giá.</p>}

        {prices && (
          <dl className="divide-y divide-line rounded-lg border border-line text-sm">
            {PERIOD_UNITS.map((unit) => (
              <div key={unit} className={cn('flex items-center justify-between px-3 py-2', unit === selection.periodUnit && 'bg-amber-50')}>
                <dt className="text-muted">Theo {PERIOD_LABELS[unit]}</dt>
                <dd>
                  <PriceTag amount={priceFor(prices, unit)} />
                </dd>
              </div>
            ))}
          </dl>
        )}

        {prices && (
          <div className="flex items-end justify-between gap-3 border-t border-line pt-4">
            <span className="text-sm text-muted">
              Tạm tính ({selection.periodCount} {PERIOD_LABELS[selection.periodUnit]})
            </span>
            {total === null ? (
              <span className="text-sm text-muted">Không bán theo {PERIOD_LABELS[selection.periodUnit]}</span>
            ) : (
              <PriceTag amount={total} className="font-display text-xl" />
            )}
          </div>
        )}
        {deposit > 0 && (
          <div className="flex items-end justify-between gap-3 text-sm">
            <span className="text-muted">
              Tiền cọc
              <span className="block text-xs">Trả cùng tiền thuê, hoàn lại khi kết thúc hợp đồng</span>
            </span>
            <PriceTag amount={deposit} />
          </div>
        )}

        <div className={cn(!ready && status !== 'anonymous' && 'opacity-80')}>{action}</div>
        {room.isWholeRentable && !isRoom && <p className="text-xs text-muted">Phòng này cũng cho thuê nguyên phòng.</p>}
      </CardBody>
    </Card>
  );
}
