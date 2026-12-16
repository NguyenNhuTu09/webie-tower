import Link from 'next/link';
import { Photo } from '@/components/photo';
import type { Building } from '@/lib/api';
import { cn } from '@/lib/cn';
import { PHOTOS } from '@/lib/media';

/**
 * Thẻ tòa nhà: ảnh, tên, địa chỉ và số ghế trống lúc này làm điểm nhấn.
 * Backend chưa lưu ảnh riêng cho từng tòa nên mọi tòa dùng chung ảnh bìa mặc định.
 */
export function BuildingCard({ building }: { building: Building }) {
  const ratio = building.seatCount ? building.availableSeatCount / building.seatCount : 0;
  const hasFree = building.availableSeatCount > 0;
  return (
    <Link
      href={`/buildings/${building.id}`}
      className="group flex flex-col overflow-hidden rounded-card bg-white shadow-card ring-1 ring-ink/[0.04] transition-colors hover:ring-navy-200"
    >
      <div className="overflow-hidden bg-navy-50">
        <Photo
          photo={PHOTOS.buildingCover}
          alt=""
          sizes="(min-width: 1152px) 368px, (min-width: 640px) 50vw, 100vw"
          className="aspect-[16/9] w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
        />
      </div>
      <div className="flex flex-1 flex-col gap-5 p-5">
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
      </div>
    </Link>
  );
}
