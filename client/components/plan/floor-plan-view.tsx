/* eslint-disable @next/next/no-img-element -- ảnh sơ đồ có thể là file tĩnh /webie-tower/..., không đi qua loader Cloudinary của next/image */
import type { FloorPlan, Room, Seat } from '@/lib/api';
import { cn } from '@/lib/cn';
import { centroid, planImageUrl, svgPoints } from '@/lib/plan';

/**
 * Ảnh isometric của tầng với lớp SVG phủ lên: vùng phòng, điểm ghế, nhãn chỉ để xem.
 * Toạ độ là pixel trên ảnh gốc nên viewBox = kích thước ảnh.
 */
export function FloorPlanView({
  plan,
  rooms,
  seats,
  alt,
  className,
}: {
  plan: FloorPlan;
  rooms: Room[];
  seats: Seat[];
  alt: string;
  className?: string;
}) {
  const r = Math.round(plan.width / 66);
  return (
    <div className={cn('relative overflow-hidden rounded-card bg-ink', className)}>
      <img src={planImageUrl(plan.image, 1600)} alt={alt} width={plan.width} height={plan.height} className="block h-auto w-full" />
      <svg viewBox={`0 0 ${plan.width} ${plan.height}`} className="absolute inset-0 size-full" aria-hidden="true">
        {rooms.map((room) =>
          room.planShape ? (
            <g key={room.id}>
              <polygon points={svgPoints(room.planShape.points)} className="fill-teal/15 stroke-teal" strokeWidth={4} />
              <PlanTag point={room.planShape.label ?? centroid(room.planShape.points)} title={room.name} size={r} />
            </g>
          ) : null,
        )}
        {plan.labels.map((label, index) => (
          <PlanTag key={index} point={label.point} title={label.title} subtitle={label.subtitle} size={r} muted />
        ))}
        {seats.map((seat) =>
          seat.planPoint ? (
            <g key={seat.id}>
              <circle
                cx={seat.planPoint[0]}
                cy={seat.planPoint[1]}
                r={r}
                className={cn('stroke-[5]', seat.kind === 'WINDOW_BAR' ? 'fill-amber/30 stroke-amber' : 'fill-teal/25 stroke-teal')}
              />
              <text x={seat.planPoint[0]} y={seat.planPoint[1]} dy="0.35em" textAnchor="middle" fontSize={r * 0.75} fontWeight={700} className="fill-white">
                {seat.code.split('-').pop()}
              </text>
            </g>
          ) : null,
        )}
      </svg>
    </div>
  );
}

function PlanTag({
  point,
  title,
  subtitle,
  size,
  muted,
}: {
  point: [number, number];
  title: string;
  subtitle?: string | null;
  size: number;
  muted?: boolean;
}) {
  const font = size * 0.8;
  const width = Math.max(title.length, subtitle?.length ?? 0) * font * 0.55 + font * 2;
  const height = subtitle ? font * 3.2 : font * 2;
  return (
    <g>
      <rect x={point[0] - width / 2} y={point[1] - height / 2} width={width} height={height} rx={font * 0.6} className={muted ? 'fill-[#0b1120]/80' : 'fill-[#0b1120]/90'} />
      <text x={point[0]} y={point[1] - (subtitle ? font * 0.45 : 0)} dy="0.35em" textAnchor="middle" fontSize={font} fontWeight={600} className="fill-white">
        {title}
      </text>
      {subtitle && (
        <text x={point[0]} y={point[1] + font * 0.85} dy="0.35em" textAnchor="middle" fontSize={font * 0.8} className="fill-white/70">
          {subtitle}
        </text>
      )}
    </g>
  );
}
