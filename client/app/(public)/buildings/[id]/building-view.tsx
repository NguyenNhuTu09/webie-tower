'use client';

import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useParams, usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Badge, EmptyState, ErrorState, PriceTag, Skeleton, StatusBadge, Tabs } from '@/components/ui';
import { Photo } from '@/components/photo';
import { FacadeExplorer } from '@/components/plan/facade-explorer';
import { FloorStack } from '@/components/public/floor-stack';
import { ApiError, catalogApi, type Floor, type Room } from '@/lib/api';
import { cn } from '@/lib/cn';
import { PHOTOS } from '@/lib/media';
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
      <div className="mx-auto w-full max-w-7xl py-10 px-5 sm:px-8 lg:px-12">
        <ErrorState message={error.message} onRetry={() => refetch()} />
      </div>
    );
  }

  const floors = [...building.floors].sort((a, b) => a.floorNumber - b.floorNumber);

  return (
    <div className="mx-auto w-full max-w-7xl py-10 px-5 sm:px-8 lg:px-12">
      <nav className="mb-3 text-sm text-muted">
        <Link href="/buildings" className="hover:text-navy">
          Tòa nhà
        </Link>{' '}
        / <span className="text-ink">{building.name}</span>
      </nav>
      {!building.facade && (
      <div className="mb-6 overflow-hidden rounded-card bg-navy-50">
        <Photo
          photo={PHOTOS.buildingCover}
          sizes="(min-width: 1152px) 1104px, 100vw"
          loading="eager"
          fetchPriority="high"
          className="aspect-[16/9] w-full object-cover sm:aspect-[3/1]"
        />
      </div>
      )}
      <header className="mb-8 flex flex-wrap items-end justify-between gap-x-10 gap-y-4 border-b border-line pb-6">
        <div>
          <h1 className="text-2xl font-semibold text-navy sm:text-3xl">{building.name}</h1>
          <p className="mt-1 text-muted">{building.address}</p>
          {building.description && <p className="mt-3 max-w-2xl text-sm text-ink/80">{building.description}</p>}
        </div>
        <p className="text-sm text-muted">
          <span className="font-display text-3xl font-semibold text-teal tabular-nums">{building.availableSeatCount}</span>
          <span className="ml-1">
            / {building.seatCount} ghế trống lúc này · {building.floorCount} tầng
          </span>
        </p>
      </header>
      {floors.length === 0 ? (
        <EmptyState title="Tòa nhà chưa có tầng nào" />
      ) : building.facade ? (
        <FacadeExplorer buildingId={building.id} buildingName={building.name} facade={building.facade} floors={floors} />
      ) : (
        <FloorRooms floors={floors} />
      )}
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

  const selectFloor = (id: number) => router.replace(`${pathname}?floor=${id}`, { scroll: false });

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <aside className="hidden lg:order-2 lg:block">
        <FloorStack floors={floors} selectedId={selected.id} onSelect={(floor) => selectFloor(floor.id)} className="lg:sticky lg:top-24" />
      </aside>
      <div className="space-y-6 lg:order-1">
        <h2 className="hidden text-xl font-semibold text-navy lg:block">
          {selected.name} <span className="text-base font-normal text-muted">· {selected.roomCount} phòng</span>
        </h2>
        <div className="lg:hidden">
          <Tabs
            value={String(selected.id)}
            onChange={(value) => selectFloor(Number(value))}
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
        </div>
        {isPending ? (
          <div className="grid gap-4 sm:grid-cols-2">
            {[0, 1].map((i) => (
              <Skeleton key={i} className="h-44 rounded-card" />
            ))}
          </div>
        ) : isError ? (
          <ErrorState message={error.message} onRetry={() => refetch()} />
        ) : rooms.length === 0 ? (
          <EmptyState title={`${selected.name} chưa có phòng nào`} />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {rooms.map((room) => (
              <RoomCard key={room.id} room={room} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * Tòa có ảnh mặt tiền: chọn tầng trên ảnh (hoặc trong danh sách bên cạnh), phóng vào tầng đó
 * rồi mở trang sơ đồ tầng.
 */
function RoomCard({ room }: { room: Room }) {
  const open = room.status === 'ACTIVE';
  const wholeUnit = room.isWholeRentable ? sellableUnits(room.prices)[0] : undefined;
  return (
    <Link
      href={`/rooms/${room.id}`}
      className="group flex flex-col gap-4 rounded-card bg-white shadow-card ring-1 ring-ink/[0.04] p-5 transition-shadow hover:shadow-raised"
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
    <div className="mx-auto w-full max-w-7xl py-16 px-5 sm:px-8 lg:px-12">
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
