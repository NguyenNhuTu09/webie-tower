/* eslint-disable @next/next/no-img-element -- ảnh mặt tiền có thể là file tĩnh /webie-tower/..., không đi qua loader Cloudinary của next/image */
'use client';

import type { Floor, PlanImage } from '@/lib/api';
import { cn } from '@/lib/cn';
import { centroid, planImageUrl, svgPoints } from '@/lib/plan';

/**
 * Ảnh mặt tiền với dải bấm được cho từng tầng (floor.facadeShape). Tầng đang trỏ tới được tô sáng;
 * bấm thì phóng to vào dải đó rồi gọi onOpen (trang sơ đồ tầng).
 */
export function FacadeMap({
  facade,
  floors,
  hoveredId,
  zoomingId,
  onHover,
  onOpen,
  alt,
  className,
}: {
  facade: PlanImage;
  floors: Floor[];
  hoveredId: number | null;
  /** Tầng đang được phóng vào (đang chuyển trang) */
  zoomingId: number | null;
  onHover: (id: number | null) => void;
  onOpen: (floor: Floor) => void;
  alt: string;
  className?: string;
}) {
  const shaped = floors.filter((f) => f.facadeShape && f.facadeShape.length >= 3);
  const zooming = shaped.find((f) => f.id === zoomingId);
  const origin = zooming ? centroid(zooming.facadeShape!) : null;

  return (
    <div className={cn('relative overflow-hidden rounded-card bg-ink', className)}>
      <div
        className="facade-zoom relative"
        data-zooming={zooming ? 'true' : 'false'}
        style={origin ? { transformOrigin: `${(origin[0] / facade.width) * 100}% ${(origin[1] / facade.height) * 100}%` } : undefined}
      >
        <img src={planImageUrl(facade.image, 1100)} alt={alt} width={facade.width} height={facade.height} className="block h-auto w-full" />
        <svg viewBox={`0 0 ${facade.width} ${facade.height}`} className="absolute inset-0 size-full">
          {shaped.map((floor) => {
            const active = floor.id === hoveredId;
            const label = centroid(floor.facadeShape!);
            return (
              <g
                key={floor.id}
                role="link"
                tabIndex={0}
                aria-label={`${floor.name}: ${floor.isBookable ? `${floor.availableSeatCount} ghế trống` : 'chỉ để xem'}`}
                className="cursor-pointer outline-none"
                onMouseEnter={() => onHover(floor.id)}
                onMouseLeave={() => onHover(null)}
                onFocus={() => onHover(floor.id)}
                onBlur={() => onHover(null)}
                onClick={() => onOpen(floor)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    onOpen(floor);
                  }
                }}
              >
                <polygon
                  points={svgPoints(floor.facadeShape!)}
                  className={cn('transition-colors', active ? 'fill-amber/35 stroke-amber' : 'fill-transparent stroke-white/0 hover:fill-amber/20')}
                  strokeWidth={4}
                />
                {active && (
                  <g pointerEvents="none">
                    <rect x={label[0] - labelWidth(floor.name) / 2} y={label[1] - 30} width={labelWidth(floor.name)} height={60} rx={14} className="fill-[#0b1120]/90" />
                    <text x={label[0]} y={label[1]} dy="0.35em" textAnchor="middle" fontSize={30} fontWeight={600} className="fill-white">
                      {floor.name}
                    </text>
                  </g>
                )}
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}

/** Bề rộng ước lượng của nhãn tên tầng (cỡ chữ 30 trên ảnh gốc). */
function labelWidth(text: string): number {
  return text.length * 16 + 48;
}
