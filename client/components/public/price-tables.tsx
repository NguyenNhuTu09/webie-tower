import { Suspense, type ReactNode } from 'react';
import Link from 'next/link';
import { Reveal } from '@/components/reveal';
import { cn } from '@/lib/cn';
import { formatVnd } from '@/lib/format';
import { COWORKING, MEETING_NOTES, MEETINGS, OFFICES, PRICE_POLICIES, VIRTUAL_OFFICE, VIRTUAL_OFFICE_TERMS } from '@/lib/price-list';
import { listPublicBuildings, publicGet } from '@/lib/seo';
import type { BuildingDetail } from '@/lib/api/types';

const TABLE_WRAP = 'overflow-x-auto rounded-card bg-white shadow-card ring-1 ring-ink/[0.04]';
const TH = 'px-4 py-3 font-medium';
const TD = 'px-4 py-3 align-top';

function Tag({ online }: { online: boolean }) {
  return online ? (
    <span className="rounded-md bg-teal-50 px-2 py-1 text-xs leading-none font-semibold whitespace-nowrap text-teal">Đặt trên web</span>
  ) : (
    <span className="rounded-md bg-subtle px-2 py-1 text-xs leading-none font-medium whitespace-nowrap text-muted">Lễ tân</span>
  );
}

/** Bảng giá coworking: hot desk theo lượt / ngày / tháng, dedicated desk. */
export function CoworkingTable() {
  return (
    <Reveal className={TABLE_WRAP}>
      <table className="w-full min-w-[38rem] text-left text-sm">
        <thead className="bg-subtle text-muted">
          <tr>
            <th className={TH}>Gói</th>
            <th className={cn(TH, 'text-right')}>Giá</th>
            <th className={TH}>Gồm</th>
            <th className={TH}>Đăng ký</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {COWORKING.map((row) => (
            <tr key={row.name}>
              <th scope="row" className={cn(TD, 'font-medium text-ink')}>
                {row.name}
              </th>
              <td className={cn(TD, 'text-right whitespace-nowrap tabular-nums')}>
                <span className="font-semibold text-ink">{formatVnd(row.price)}</span>
                <span className="text-muted">{row.per}</span>
              </td>
              <td className={cn(TD, 'text-muted')}>{row.note}</td>
              <td className={TD}>
                <Tag online={row.online} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </Reveal>
  );
}

/** Bảng giá văn phòng riêng: hợp đồng 6 và 12 tháng. */
export function OfficeTable() {
  return (
    <Reveal className={TABLE_WRAP}>
      <table className="w-full min-w-[40rem] text-left text-sm">
        <thead className="bg-subtle text-muted">
          <tr>
            <th className={TH}>Phòng</th>
            <th className={TH}>Sức chứa</th>
            <th className={cn(TH, 'text-right')}>HĐ 6 tháng</th>
            <th className={cn(TH, 'text-right')}>HĐ 12 tháng</th>
            <th className={cn(TH, 'text-right')}>Theo chỗ</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {OFFICES.map((row) => (
            <tr key={row.name}>
              <th scope="row" className={TD}>
                <span className="block font-medium text-ink">{row.name}</span>
                <span className="text-xs font-normal text-muted">{row.areaM2.toLocaleString('vi-VN')} m²</span>
              </th>
              <td className={cn(TD, 'text-muted')}>{row.seats}</td>
              <td className={cn(TD, 'text-right font-semibold text-ink tabular-nums')}>{formatVnd(row.month6)}</td>
              <td className={cn(TD, 'text-right font-semibold text-ink tabular-nums')}>{formatVnd(row.month12)}</td>
              <td className={cn(TD, 'text-right whitespace-nowrap text-muted tabular-nums')}>{row.perSeat}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="border-t border-line px-4 py-3 text-xs text-muted">Giá mỗi tháng. Lễ tân làm hợp đồng và nhận cọc; trên web, giá tháng là giá hợp đồng 6 tháng, thuê theo năm là giá hợp đồng 12 tháng.</p>
    </Reveal>
  );
}

/** Bảng giá phòng họp và hội trường: giờ, buổi 4 giờ, ngày 8 giờ. */
export function MeetingTable() {
  const cell = (v: number | null) => (v === null ? <span className="text-muted">—</span> : formatVnd(v));
  return (
    <Reveal className={TABLE_WRAP}>
      <table className="w-full min-w-[40rem] text-left text-sm">
        <thead className="bg-subtle text-muted">
          <tr>
            <th className={TH}>Phòng</th>
            <th className={cn(TH, 'text-right')}>Giờ</th>
            <th className={cn(TH, 'text-right')}>Buổi 4 giờ (−15%)</th>
            <th className={cn(TH, 'text-right')}>Ngày 8 giờ (−25%)</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {MEETINGS.map((row) => (
            <tr key={row.name}>
              <th scope="row" className={TD}>
                <span className="block font-medium text-ink">
                  {row.name} <span className="font-normal text-muted">· {row.capacity} người</span>
                </span>
                {row.note && <span className="text-xs font-normal text-muted">{row.note}</span>}
              </th>
              <td className={cn(TD, 'text-right font-semibold text-ink tabular-nums')}>{formatVnd(row.hour)}</td>
              <td className={cn(TD, 'text-right tabular-nums')}>{cell(row.session)}</td>
              <td className={cn(TD, 'text-right tabular-nums')}>{cell(row.day)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <ul className="space-y-1 border-t border-line px-4 py-3 text-xs text-muted">
        {MEETING_NOTES.map((note) => (
          <li key={note}>{note}</li>
        ))}
      </ul>
    </Reveal>
  );
}

/** Link tới form liên hệ với nhu cầu (một mục trong CONTACT_TOPICS) và lời nhắn điền sẵn. */
export function contactHref(topic: string, note?: string): string {
  const params = new URLSearchParams({ topic });
  if (note) params.set('note', note);
  return `/contact?${params}`;
}

/** Ba gói văn phòng ảo. */
export function VirtualOfficePlans({ cta = true }: { cta?: boolean }) {
  return (
    <div>
      <div className="grid gap-4 md:grid-cols-3">
        {VIRTUAL_OFFICE.map((plan, i) => (
          <Reveal
            key={plan.name}
            delay={i * 80}
            className={cn('flex flex-col rounded-card bg-white p-6 shadow-card ring-1', plan.highlight ? 'ring-amber' : 'ring-ink/[0.04]')}
          >
            <div className="flex items-center justify-between gap-3">
              <h3 className="font-display text-xl font-semibold text-navy">{plan.name}</h3>
              {plan.highlight && <span className="rounded-md bg-amber-100 px-2 py-1 text-xs leading-none font-semibold text-amber-deep">Hay chọn nhất</span>}
            </div>
            <p className="mt-4">
              <span className="font-display text-3xl font-semibold text-ink tabular-nums">{formatVnd(plan.price)}</span>
              <span className="text-muted">/tháng</span>
            </p>
            <ul className="mt-5 flex-1 space-y-2 border-t border-line pt-5 text-sm">
              {plan.includes.map((item) => (
                <li key={item} className="flex gap-2">
                  <span aria-hidden="true" className="text-teal">
                    ✓
                  </span>
                  <span className="text-ink">{item}</span>
                </li>
              ))}
            </ul>
            {cta && (
              <Link
                href={contactHref('Văn phòng ảo', `Đăng ký văn phòng ảo gói ${plan.name}.`)}
                className="mt-6 text-sm font-semibold text-teal hover:underline"
              >
                Đăng ký gói {plan.name} →
              </Link>
            )}
          </Reveal>
        ))}
      </div>
      <p className="mt-4 text-sm text-muted">{VIRTUAL_OFFICE_TERMS}</p>
    </div>
  );
}

/** Chính sách đi kèm: cọc, tăng giá khi gia hạn, huỷ. */
export function PolicyList({ className }: { className?: string }) {
  return (
    <ul className={cn('space-y-3', className)}>
      {PRICE_POLICIES.map((p, i) => (
        <li key={p} className="flex gap-4">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-tile bg-navy-50 text-sm font-semibold text-navy tabular-nums">{i + 1}</span>
          <p className="pt-1 text-ink">{p}</p>
        </li>
      ))}
    </ul>
  );
}

/**
 * Link tới trang đặt chỗ của một tầng Webie Tower (tìm theo số tầng trong dữ liệu thật).
 * Backend không trả lời hoặc không có tầng đó thì trỏ về trang tòa nhà.
 */
export async function floorHref(floorNumber: number): Promise<string> {
  const list = await listPublicBuildings();
  const building = list?.items.find((b) => b.name === 'Webie Tower') ?? list?.items[0];
  if (!building) return '/buildings';
  const detail = await publicGet<BuildingDetail>(`/buildings/${building.id}`);
  const floor = detail?.floors.find((f) => f.floorNumber === floorNumber);
  return floor ? `/buildings/${building.id}/floors/${floor.id}` : `/buildings/${building.id}`;
}

/** Ảnh phối cảnh của chính tòa Webie Tower (file tĩnh trong /webie-tower/photos), kèm chú thích. */
export function TowerPhoto({ file, caption, className }: { file: string; caption: string; className?: string }) {
  return (
    <figure className={cn('relative aspect-[4/3] overflow-hidden rounded-card bg-navy-50', className)}>
      {/* eslint-disable-next-line @next/next/no-img-element -- ảnh tĩnh trong public/, không qua loader Cloudinary */}
      <img src={`/webie-tower/photos/${file}.webp`} alt={caption} className="absolute inset-0 size-full object-cover" />
      <figcaption className="absolute right-0 bottom-0 rounded-tl-lg bg-ink/60 px-2.5 py-1 text-[11px] text-white/85 backdrop-blur-sm">{caption}</figcaption>
    </figure>
  );
}

async function FloorLinkAsync({ floor, className, children }: { floor: number; className: string; children: ReactNode }) {
  return (
    <Link href={await floorHref(floor)} className={className}>
      {children}
    </Link>
  );
}

/** Nút tới sơ đồ đặt chỗ của một tầng; lúc đang tìm tầng thì trỏ tạm về trang tòa nhà. */
export function FloorLink({ floor, className, children }: { floor: number; className: string; children: ReactNode }) {
  return (
    <Suspense
      fallback={
        <Link href="/buildings" className={className}>
          {children}
        </Link>
      }
    >
      <FloorLinkAsync floor={floor} className={className}>
        {children}
      </FloorLinkAsync>
    </Suspense>
  );
}
