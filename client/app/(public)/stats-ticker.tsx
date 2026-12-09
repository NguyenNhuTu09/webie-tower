'use client';

import { useQuery } from '@tanstack/react-query';
import { catalogApi } from '@/lib/api';
import { MAX_PERIOD_COUNT } from '@/lib/period';
import { queryKeys } from '@/lib/query-keys';

/** Thời gian giữ chỗ mặc định của backend (BOOKING_HOLD_MINUTES). */
const HOLD_MINUTES = 15;

/**
 * Dải chữ chạy ngang dưới hero: số ghế trống thật lúc này và vài điều khách thuê cần biết.
 * Dừng khi rê chuột vào; người dùng bật "giảm chuyển động" thì đứng yên và cuộn ngang được.
 */
export function StatsTicker() {
  const list = { page: 1, limit: 50 };
  const { data } = useQuery({
    queryKey: queryKeys.buildings.list(list),
    queryFn: ({ signal }) => catalogApi.listBuildings(list, signal),
  });

  const items: string[] = [];
  if (data && data.items.length > 0) {
    const free = data.items.reduce((sum, b) => sum + b.availableSeatCount, 0);
    const floors = data.items.reduce((sum, b) => sum + b.floorCount, 0);
    items.push(`${free} ghế đang trống`);
    items.push(data.items.length > 1 ? `${floors} tầng ở ${data.items.length} tòa nhà` : `${floors} tầng ở ${data.items[0].name}`);
  }
  items.push(`Giữ chỗ ${HOLD_MINUTES} phút trong lúc thanh toán`, `Thuê từ 1 ngày đến ${MAX_PERIOD_COUNT.YEAR} năm`, 'Hóa đơn in được ngay sau khi trả', 'Gia hạn giữ đúng ghế cũ');

  const row = (hidden: boolean) => (
    <ul aria-hidden={hidden || undefined} className="flex shrink-0 items-center">
      {items.map((item) => (
        <li key={item} className="flex items-center gap-6 pr-6 whitespace-nowrap">
          <span>{item}</span>
          <span aria-hidden="true" className="size-1.5 rotate-45 bg-amber" />
        </li>
      ))}
    </ul>
  );

  return (
    <div className="ticker overflow-x-auto border-b border-line bg-navy py-3 text-sm font-medium text-white/90 [scrollbar-width:none]">
      <div className="ticker-track flex w-max">
        {row(false)}
        {row(true)}
      </div>
    </div>
  );
}
