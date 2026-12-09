import Link from 'next/link';
import type { Building } from '@/lib/api';
import { cn } from '@/lib/cn';

/** Thẻ tòa nhà: tên, địa chỉ và số ghế trống lúc này làm điểm nhấn. */
export function BuildingCard({ building }: { building: Building }) {
  const ratio = building.seatCount ? building.availableSeatCount / building.seatCount : 0;
  const hasFree = building.availableSeatCount > 0;
  return (
    <Link
      href={`/buildings/${building.id}`}
      className="group flex flex-col gap-5 rounded-card border border-line bg-white p-5 transition-colors hover:border-navy-200"
    >
      <div>
        <h3 className="text-xl font-semibold text-navy group-hover:underline">{building.name}</h3>
        <p className="mt-1 text-sm text-muted">{building.address}</p>
      </div>
      <div className="mt-auto space-y-2">
        <p className="flex items-baseline justify-between gap-3 text-sm text-muted">
          <span>
            <span className={cn('font-display text-3xl font-semibold tabular-nums', hasFree ? 'text-teal' : 'text-muted')}>{building.availableSeatCount}</span>
            <span className="ml-1">/ {building.seatCount} ghế trống</span>
          </span>
          <span>{building.floorCount} tầng</span>
        </p>
        <div className="h-1.5 overflow-hidden rounded-full bg-navy-50" aria-hidden="true">
          <div className="h-full rounded-full bg-teal" style={{ width: `${Math.round(ratio * 100)}%` }} />
        </div>
      </div>
    </Link>
  );
}
