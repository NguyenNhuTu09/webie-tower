import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Skeleton } from '@/components/ui';
import { formatVnd } from '@/lib/format';
import { getPublicRoom, metaDescription } from '@/lib/seo';
import { RoomView } from './room-view';

export async function generateMetadata({ params }: PageProps<'/rooms/[id]'>): Promise<Metadata> {
  const { id } = await params;
  const room = Number(id) > 0 ? await getPublicRoom(Number(id)) : null;
  if (!room) return { title: 'Chọn chỗ' };
  const title = `${room.name} · ${room.building.name}`;
  const seatPrices = room.seats.map((s) => s.prices.day).filter((p): p is number => p !== null);
  const from = seatPrices.length ? Math.min(...seatPrices) : null;
  const description = metaDescription(
    `${room.floor.name}, ${room.building.name}. ${room.availableSeatCount}/${room.seatCount} ghế đang trống` +
      (from ? `, từ ${formatVnd(from)}/ngày.` : '.') +
      ' Xem sơ đồ ghế và đặt chỗ trực tuyến.',
  );
  return {
    title,
    description,
    // Đặt chỗ nằm trên trang sơ đồ tầng (trang này chỉ chuyển hướng), nên canonical trỏ về tầng.
    alternates: { canonical: `/buildings/${room.building.id}/floors/${room.floor.id}` },
    openGraph: { title, description, url: `/buildings/${room.building.id}/floors/${room.floor.id}` },
  };
}

export default function RoomPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto w-full max-w-7xl space-y-4 py-10 px-5 sm:px-8 lg:px-12">
          <Skeleton className="h-10 w-1/3" />
          <Skeleton className="h-96 w-full rounded-card" />
        </div>
      }
    >
      <RoomView />
    </Suspense>
  );
}
