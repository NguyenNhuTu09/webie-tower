'use client';

import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useParams, usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Badge, EmptyState, ErrorState, PriceTag, Skeleton, StatusBadge, Tabs } from '@/components/ui';
import { ApiError, catalogApi, type Floor, type Room } from '@/lib/api';
import { cn } from '@/lib/cn';
import { queryKeys } from '@/lib/query-keys';
import { lowestPrice, sellableUnits } from '@/lib/period';
import { ROOM_STATUS, statusView } from '@/lib/status';

export function BuildingView() {
  const params = useParams<{ id: string }>();
  const id = Number(params.id);
  const { data: building, isPending, isError, error, refetch } = useQuery({
    queryKey: queryKeys.buildings.detail(id),
    queryFn: ({ signal }) => catalogApi.getBuilding(id, signal),
    enabled: Number.isInteger(id) && id > 0,
  });

  if (!Number.isInteger(id) || id <= 0 || (error instanceof ApiError && error.status === 404)) {
    return <NotFound />;
  }
  if (isPending) return <Skeleton className="h-64 rounded-none" />;
  if (isError) {
    return (
      <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6">
        <ErrorState message={error.message} onRetry={() => refetch()} />
      </div>
    );
  }

  const floors = [...building.floors].sort((a, b) => a.floorNumber - b.floorNumber);

  return (
    <>
      <section className="architectural-grid bg-navy text-white">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
          <nav className="mb-4 text-sm text-white/60">
            <Link href="/buildings" className="hover:text-white">
              Tòa nhà
            </Link>{' '}
            / <span className="text-white/90">{building.name}</span>
          </nav>
          <h1 className="text-3xl font-semibold sm:text-5xl">{building.name}</h1>
          <p className="mt-2 text-white/75">{building.address}</p>
          {building.description && <p className="mt-4 max-w-2xl text-sm text-white/70">{building.description}</p>}
          <dl className="mt-8 flex flex-wrap gap-x-10 gap-y-4">
            <Stat label="Tầng" value={building.floorCount} />
            <Stat label="Tổng số ghế" value={building.seatCount} />
            <Stat label="Ghế trống lúc này" value={building.availableSeatCount} highlight />
          </dl>
        </div>
      </section>
      <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6">
        {floors.length === 0 ? (
          <EmptyState title="Tòa nhà chưa có tầng nào" />
        ) : (
          <FloorRooms floors={floors} />
        )}
      </div>
    </>
  );
}

function Stat({ label, value, highlight }: { label: string; value: number; highlight?: boolean }) {
  return (
    <div>
      <dt className="text-xs uppercase tracking-widest text-white/60">{label}</dt>
      <dd className={cn('font-display text-3xl font-semibold', highlight ? 'text-amber' : 'text-white')}>{value}</dd>
    </div>
  );
}

/** Tab theo tầng (giữ trên URL ?floor=), mỗi tầng tải danh sách phòng khi được chọn. */
function FloorRooms({ floors }: { floors: Floor[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const selected = floors.find((f) => String(f.id) === searchParams.get('floor')) ?? floors[0];

  const { data: rooms, isPending, isError, error, refetch } = useQuery({
    queryKey: queryKeys.floors.rooms(selected.id),
    queryFn: ({ signal }) => catalogApi.listRooms(selected.id, signal),
  });

  return (
    <div className="space-y-6">
      <Tabs
        value={String(selected.id)}
        onChange={(value) => router.replace(`${pathname}?floor=${value}`, { scroll: false })}
        items={floors.map((floor) => ({
          value: String(floor.id),
          label: (
            <span className="flex items-center gap-2">
              {floor.name}
              <span className="rounded-full bg-teal-50 px-1.5 text-xs text-teal">{floor.availableSeatCount}</span>
            </span>
          ),
        }))}
      />
      {isPending ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-44 rounded-card" />
          ))}
        </div>
      ) : isError ? (
        <ErrorState message={error.message} onRetry={() => refetch()} />
      ) : rooms.length === 0 ? (
        <EmptyState title={`${selected.name} chưa có phòng nào`} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {rooms.map((room) => (
            <RoomCard key={room.id} room={room} />
          ))}
        </div>
      )}
    </div>
  );
}

function RoomCard({ room }: { room: Room }) {
  const open = room.status === 'ACTIVE';
  const wholeUnit = room.isWholeRentable ? sellableUnits(room.prices)[0] : undefined;
  return (
    <Link
      href={`/rooms/${room.id}`}
      className="group flex flex-col gap-4 rounded-card border border-line bg-white p-5 shadow-card transition-shadow hover:shadow-lg"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-lg font-semibold text-navy group-hover:underline">{room.name}</h3>
          <p className="text-sm text-muted">Sức chứa {room.capacity} người</p>
        </div>
        {!open && <StatusBadge status={statusView(ROOM_STATUS, room.status)} />}
      </div>
      <div className="flex flex-wrap gap-2">
        {room.isWholeRentable && <Badge>Thuê nguyên phòng</Badge>}
        {room.seatCount > 0 && <Badge className="bg-teal-50 text-teal">Đặt từng ghế</Badge>}
      </div>
      <div className="mt-auto flex items-end justify-between gap-3 text-sm">
        <span className={cn('font-semibold', open && room.availableSeatCount > 0 ? 'text-teal' : 'text-muted')}>
          {room.availableSeatCount}/{room.seatCount} ghế trống
        </span>
        {wholeUnit && (
          <span className="text-right text-xs text-muted">
            Nguyên phòng từ
            <br />
            <PriceTag amount={lowestPrice([room.prices], wholeUnit)} unit={wholeUnit} className="text-sm" />
          </span>
        )}
      </div>
    </Link>
  );
}

function NotFound() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6">
      <EmptyState
        title="Không tìm thấy tòa nhà"
        description="Tòa nhà không tồn tại hoặc đã ngừng hoạt động."
        action={
          <Link href="/buildings" className="text-sm font-semibold text-teal hover:underline">
            Về danh sách tòa nhà
          </Link>
        }
      />
    </div>
  );
}
