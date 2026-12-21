'use client';

import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { useEffect } from 'react';
import { EmptyState, ErrorState, Skeleton } from '@/components/ui';
import { ApiError, catalogApi } from '@/lib/api';
import { roomBookingHref } from '@/lib/plan';
import { queryKeys } from '@/lib/query-keys';

/** Tham số kỳ thuê của link cũ (/rooms/5?start=&unit=&count=) được chuyển sang trang sơ đồ tầng. */
const CARRIED = ['start', 'unit', 'count'] as const;

/**
 * /rooms/[id]: đặt chỗ nay làm chung trên trang sơ đồ tầng (giao diện tối, khung đặt chỗ bên phải),
 * nên trang phòng chỉ tìm tầng của phòng rồi chuyển sang đó, chọn sẵn phòng hoặc ghế (?seat=).
 * Giữ đường dẫn này cho link cũ, email và trang "Đặt lại".
 */
export function RoomView() {
  const params = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const router = useRouter();
  const id = Number(params.id);
  const valid = Number.isInteger(id) && id > 0;
  const { data: room, isError, error, refetch } = useQuery({
    queryKey: queryKeys.rooms.detail(id),
    queryFn: ({ signal }) => catalogApi.getRoom(id, signal),
    enabled: valid,
  });

  useEffect(() => {
    if (!room) return;
    const seat = Number(searchParams.get('seat'));
    const seatId = room.seats.some((s) => s.id === seat) && searchParams.get('mode') !== 'room' ? seat : null;
    const href = new URL(roomBookingHref(room, seatId), window.location.origin);
    for (const key of CARRIED) {
      const value = searchParams.get(key);
      if (value && !href.searchParams.has(key)) href.searchParams.set(key, value);
    }
    router.replace(`${href.pathname}${href.search}`, { scroll: true });
  }, [room, searchParams, router]);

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
  if (isError) {
    return (
      <Page>
        <ErrorState message={error.message} onRetry={() => refetch()} />
      </Page>
    );
  }
  return (
    <Page>
      <p className="sr-only" role="status">
        Đang mở sơ đồ tầng…
      </p>
      <Skeleton className="h-8 w-1/3" />
      <Skeleton className="mt-6 aspect-[16/10] w-full rounded-card" />
    </Page>
  );
}

function Page({ children }: { children: React.ReactNode }) {
  return (
    <div className="theme-night flex flex-1 flex-col bg-warm-white">
      <div className="mx-auto w-full max-w-7xl py-10 px-5 sm:px-8 lg:px-12">{children}</div>
    </div>
  );
}
