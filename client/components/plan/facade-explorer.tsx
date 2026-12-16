'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import type { Floor, PlanImage } from '@/lib/api';
import { CodeTile } from '@/components/ui';
import { cn } from '@/lib/cn';
import { FacadeMap } from './facade-map';

/**
 * Mặt tiền tòa nhà bấm được theo tầng, kèm danh sách tầng và số chỗ trống.
 * Bấm một tầng: phóng to dải tầng đó rồi mở sơ đồ tầng (bỏ hiệu ứng khi người dùng bật giảm chuyển động).
 */
export function FacadeExplorer({
  buildingId,
  buildingName,
  facade,
  floors,
  title = 'Chọn tầng',
}: {
  buildingId: number;
  buildingName: string;
  facade: PlanImage;
  floors: Floor[];
  title?: string;
}) {
  const router = useRouter();
  const [hovered, setHovered] = useState<number | null>(null);
  const [zooming, setZooming] = useState<number | null>(null);
  const top = [...floors].sort((a, b) => b.floorNumber - a.floorNumber);
  const href = (floor: Floor) => `/buildings/${buildingId}/floors/${floor.id}`;

  function open(floor: Floor) {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || !floor.facadeShape) return router.push(href(floor));
    setZooming(floor.id);
    window.setTimeout(() => router.push(href(floor)), 320);
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)] lg:items-start">
      <FacadeMap
        facade={facade}
        floors={floors}
        hoveredId={hovered}
        zoomingId={zooming}
        onHover={setHovered}
        onOpen={open}
        alt={`Mặt tiền ${buildingName}`}
        className="mx-auto w-full max-w-md lg:sticky lg:top-24"
      />
      <div>
        <h2 className="mb-1 text-xl font-semibold text-navy">{title}</h2>
        <p className="mb-4 text-sm text-muted">Bấm vào một tầng trên ảnh hoặc trong danh sách để xem sơ đồ và chọn chỗ.</p>
        <ol className="space-y-2">
          {top.map((floor) => (
            <li key={floor.id}>
              <Link
                href={href(floor)}
                onClick={(event) => {
                  if (event.metaKey || event.ctrlKey || event.shiftKey) return;
                  event.preventDefault();
                  open(floor);
                }}
                onMouseEnter={() => setHovered(floor.id)}
                onMouseLeave={() => setHovered(null)}
                onFocus={() => setHovered(floor.id)}
                onBlur={() => setHovered(null)}
                className={cn(
                  'flex items-center gap-4 rounded-card p-3 pr-5 shadow-card ring-1 transition-[box-shadow,background-color]',
                  hovered === floor.id ? 'bg-amber-50 ring-amber/50' : 'bg-white ring-ink/[0.04] hover:shadow-raised',
                )}
              >
                <CodeTile size="lg" tone={hovered === floor.id ? 'solid' : floor.isBookable ? 'navy' : 'muted'}>
                  {floor.floorNumber < 0 ? `B${-floor.floorNumber}` : floor.floorNumber}
                </CodeTile>
                <span className="min-w-0 flex-1">
                  <span className="block font-medium text-ink">{floor.name}</span>
                  {floor.description && <span className="block truncate text-sm text-muted">{floor.description}</span>}
                </span>
                <span
                  className={cn(
                    'shrink-0 rounded-md px-2 py-1 text-xs font-semibold leading-none',
                    !floor.isBookable ? 'bg-subtle text-muted' : floor.seatCount > 0 && floor.availableSeatCount > 0 ? 'bg-teal-50 text-teal' : 'bg-navy-50 text-navy',
                  )}
                >
                  {!floor.isBookable ? 'Chỉ xem' : floor.seatCount > 0 ? `${floor.availableSeatCount}/${floor.seatCount} ghế trống` : `${floor.roomCount} phòng`}
                </span>
              </Link>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
