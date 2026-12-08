import Link from 'next/link';
import type { Building } from '@/lib/api';
import { cn } from '@/lib/cn';

/** Thẻ tòa nhà: khối navy lưới kiến trúc + địa chỉ + số ghế trống lúc này. */
export function BuildingCard({ building }: { building: Building }) {
  const ratio = building.seatCount ? building.availableSeatCount / building.seatCount : 0;
  return (
    <Link
      href={`/buildings/${building.id}`}
      className="group flex flex-col overflow-hidden rounded-card border border-line bg-white shadow-card transition-shadow hover:shadow-lg"
    >
      <div className="architectural-grid relative flex h-36 items-end bg-navy p-4">
        <span aria-hidden="true" className="absolute top-4 right-4 h-16 w-3 rounded-sm bg-amber" />
        <h3 className="text-xl font-semibold text-white group-hover:underline">{building.name}</h3>
      </div>
      <div className="flex flex-1 flex-col gap-3 p-4">
        <p className="text-sm text-muted">{building.address}</p>
        <div className="mt-auto flex items-center justify-between text-sm">
          <span className="text-muted">{building.floorCount} tầng</span>
          <span className={cn('font-semibold', building.availableSeatCount > 0 ? 'text-teal' : 'text-muted')}>
            {building.availableSeatCount}/{building.seatCount} ghế trống
          </span>
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-navy-50" aria-hidden="true">
          <div className="h-full rounded-full bg-teal" style={{ width: `${Math.round(ratio * 100)}%` }} />
        </div>
      </div>
    </Link>
  );
}
