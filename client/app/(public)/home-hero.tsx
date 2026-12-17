/* eslint-disable @next/next/no-img-element -- ảnh mặt tiền dự phòng là file tĩnh /webie-tower/..., không đi qua loader Cloudinary */
'use client';

import { useQueries, useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Tower3D } from '@/components/tower3d/tower-3d';
import { catalogApi, type BuildingDetail } from '@/lib/api';
import { cn } from '@/lib/cn';
import { planImageUrl } from '@/lib/plan';
import { queryKeys } from '@/lib/query-keys';
import { compactVnd, roofFloorNumber, summarizeFloor, towerStats, UNIT_SHORT, type FloorSummary } from '@/lib/tower';
import { WEBIE } from '@/lib/webie';

/** Đánh dấu trang đang có hero tối để header đổi sang nền tối (biến thể hero-dark:). Effect bị gỡ khi trang bị ẩn. */
function useHeroDarkFlag() {
  useEffect(() => {
    document.documentElement.dataset.heroDark = '';
    return () => {
      delete document.documentElement.dataset.heroDark;
    };
  }, []);
}

export function useBuilding() {
  const list = { page: 1, limit: 10 };
  const buildings = useQuery({
    queryKey: queryKeys.buildings.list(list),
    queryFn: ({ signal }) => catalogApi.listBuildings(list, signal),
  });
  const pick = buildings.data?.items.find((b) => b.facade !== null && b.status === 'ACTIVE') ?? buildings.data?.items.find((b) => b.status === 'ACTIVE');
  const building = useQuery({
    queryKey: queryKeys.buildings.detail(pick?.id ?? 0),
    queryFn: ({ signal }) => catalogApi.getBuilding(pick!.id, signal),
    enabled: !!pick,
  });
  return building.data ?? null;
}

export function useSummaries(building: BuildingDetail | null) {
  const floors = building?.floors ?? [];
  const plans = useQueries({
    queries: floors
      .filter((f) => f.isBookable)
      .map((f) => ({
        queryKey: queryKeys.floors.plan(f.id),
        queryFn: ({ signal }: { signal: AbortSignal }) => catalogApi.getFloorPlan(f.id, signal),
        staleTime: 60_000,
      })),
  });
  const loaded = plans.flatMap((q) => (q.data ? [q.data] : []));
  const loadedKey = loaded.map((p) => p.floor.id).join(',');
  return useMemo(() => {
    const roof = roofFloorNumber(floors);
    const byFloor = new Map(loaded.map((p) => [p.floor.id, p]));
    const summaries = [...floors]
      .sort((a, b) => b.floorNumber - a.floorNumber)
      .map((f) => summarizeFloor(f, f.floorNumber === roof, byFloor.get(f.id)));
    const allLoaded = loaded.length === plans.length && floors.length > 0;
    return { summaries, stats: allLoaded ? towerStats(floors, loaded) : null };
    // loaded đổi khi loadedKey đổi
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [building, loadedKey, plans.length]);
}

export function freeText(s: FloorSummary): string {
  if (!s.isBookable) return s.isRoof ? 'Chỉ xem · tầng thượng' : 'Chỉ xem';
  if (!s.free) return '…';
  return `${s.free.count}/${s.free.total} ${s.free.noun} trống`;
}

export function priceText(s: FloorSummary): string | null {
  if (!s.priceFrom) return null;
  return `${compactVnd(s.priceFrom.amount)}/${UNIT_SHORT[s.priceFrom.unit]}`;
}

/**
 * Hero trang chủ nền tối: tòa nhà 3D xoay được giữa khu phố lúc chạng vạng, danh sách tầng bên phải,
 * rê lên tầng (trên tòa hoặc trong danh sách) hiện thẻ tầng, bấm để mở sơ đồ tầng.
 * Trên điện thoại: chạm một tầng hiện thẻ trượt lên từ đáy.
 */
export function HomeHero({ intro }: { intro: ReactNode }) {
  useHeroDarkFlag();
  const router = useRouter();
  const building = useBuilding();
  const { summaries, stats } = useSummaries(building);
  const [hovered, setHovered] = useState<number | null>(null);
  const [sheet, setSheet] = useState<number | null>(null);
  const [wide, setWide] = useState(false);

  useEffect(() => {
    const media = window.matchMedia('(min-width: 1024px)');
    const update = () => setWide(media.matches);
    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);

  const href = (id: number) => (building ? `/buildings/${building.id}/floors/${id}` : '/buildings');
  const levels = useMemo(
    () => summaries.map((s) => ({ id: s.id, floorNumber: s.floorNumber, isBookable: s.isBookable, isRoof: s.isRoof })),
    [summaries],
  );
  const firstFree = summaries.find((s) => s.isBookable && s.free && s.free.count > 0 && s.free.noun === 'chỗ') ?? summaries.find((s) => s.isBookable);
  const active = summaries.find((s) => s.id === (wide ? hovered : (sheet ?? hovered))) ?? null;

  function select(id: number) {
    if (window.matchMedia('(hover: none)').matches) setSheet(id);
    else router.push(href(id));
  }

  return (
    <section className="hero-dark relative isolate flex flex-col overflow-hidden bg-ink text-white lg:block">
      <div className="relative order-2 h-[24rem] sm:h-[30rem] lg:absolute lg:inset-0 lg:h-auto">
        {/* Trời chạng vạng: tối ở trên, cam ở đường chân trời; mặt đất 3D che phần dưới */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[linear-gradient(180deg,#0b1120_0%,#151b33_34%,#3b2a3a_56%,#a2532a_74%,#d9822f_84%,#3a2422_100%)]"
        />

        <Tower3D
          levels={levels}
          highlighted={active?.id ?? null}
          offsetX={wide ? 0.045 : 0}
          onHover={setHovered}
          onSelect={select}
          label={building ? `Mô hình 3D ${building.name}, kéo để xoay, rê lên tầng để xem chỗ trống` : 'Mô hình 3D tòa nhà'}
          className="absolute inset-0"
          fallback={
            building?.facade ? (
              <img src={planImageUrl(building.facade.image, 1100)} alt={`Mặt tiền ${building.name}`} className="mx-auto h-full w-auto object-contain lg:ml-[52%]" />
            ) : null
          }
        />
        {/* Tối dần sang trái để chữ dễ đọc trên nền phố */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 hidden w-[55%] bg-gradient-to-r from-ink/85 via-ink/45 to-transparent lg:block" />
        {/* Mặt đất mờ dần vào phần dưới cho liền với nội dung bên dưới */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-ink to-transparent" />
      </div>

      <div className="relative order-1 mx-auto w-full max-w-7xl px-5 sm:px-8 lg:pointer-events-none lg:flex lg:min-h-[min(54rem,calc(100svh-4rem))] lg:items-center lg:px-12">
        <div className="relative z-10 max-w-xl py-12 lg:pointer-events-none lg:py-24 [&_a]:pointer-events-auto">
          {intro}
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link
              href={firstFree ? href(firstFree.id) : '/buildings'}
              className="inline-flex h-14 items-center justify-center gap-2 rounded-control bg-amber px-7 font-semibold text-ink shadow-[0_10px_30px_-8px_rgba(245,158,11,0.6)] hover:bg-amber-hover"
            >
              Mở sơ đồ đặt chỗ <span aria-hidden="true">→</span>
            </Link>
            <Link
              href="/contact"
              className="inline-flex h-14 items-center justify-center rounded-control bg-white/5 px-7 font-semibold text-white ring-1 ring-white/15 hover:bg-white/10"
            >
              Đặt lịch tham quan
            </Link>
          </div>
          <HeroStats stats={stats} />
        </div>

        <FloorRail summaries={summaries} active={active} hrefFor={href} onHover={setHovered} className="hidden lg:block" />
      </div>

      <p className="pointer-events-none absolute inset-x-0 bottom-6 hidden items-center justify-center gap-3 text-sm text-white/55 lg:flex">
        <span aria-hidden="true" className="inline-block h-7 w-4.5 rounded-full ring-1 ring-white/30">
          <span className="mx-auto mt-1.5 block h-1.5 w-0.5 rounded-full bg-white/50" />
        </span>
        Kéo để xoay · rê lên tầng để xem · bấm để đặt chỗ
      </p>

      {/* Điện thoại: hàng tầng cuộn ngang dưới mô hình */}
      <nav aria-label="Chọn tầng" className="relative z-10 order-3 -mt-6 pb-8 lg:hidden">
        <ol className="flex gap-2 overflow-x-auto px-5 pb-1 sm:px-8">
          {summaries.map((s) => (
            <li key={s.id} className="shrink-0">
              <button
                type="button"
                onClick={() => setSheet(s.id)}
                className={cn(
                  'flex items-center gap-2 rounded-full py-1.5 pr-3.5 pl-1.5 text-sm ring-1 backdrop-blur',
                  sheet === s.id ? 'bg-ink/90 ring-amber' : 'bg-ink/70 ring-white/10',
                )}
              >
                <FloorCode summary={s} active={sheet === s.id} />
                {s.name}
              </button>
            </li>
          ))}
        </ol>
      </nav>

      {active && !wide && sheet !== null && (
        <div className="fixed inset-x-3 bottom-[5.25rem] z-30 lg:hidden">
          <FloorCard summary={active} href={href(active.id)} onClose={() => setSheet(null)} compact />
        </div>
      )}
    </section>
  );
}

function HeroStats({ stats }: { stats: ReturnType<typeof towerStats> | null }) {
  const items = [
    { value: stats?.desks, label: 'hot desk trống', dot: true },
    { value: stats?.meetingRooms, label: 'phòng họp trống' },
    { value: stats?.offices, label: 'văn phòng trống' },
  ];
  return (
    <dl className="mt-10 grid grid-cols-3 gap-4 border-t border-white/10 pt-6 sm:max-w-md">
      {items.map((item) => (
        <div key={item.label}>
          <dt className="sr-only">{item.label}</dt>
          <dd className="text-3xl font-medium tabular-nums sm:text-4xl">
            {item.value ? (
              <>
                {item.value.free}
                <span className="text-lg text-white/45">/{item.value.total}</span>
              </>
            ) : (
              <span className="inline-block h-9 w-16 animate-pulse rounded-md bg-white/10" />
            )}
          </dd>
          <dd className="mt-1 flex items-center gap-1.5 text-sm text-white/60" aria-hidden="true">
            {item.dot && <span className="size-2 rounded-full bg-teal-300" />}
            {item.label}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function FloorCode({ summary, active }: { summary: FloorSummary; active: boolean }) {
  return (
    <span
      className={cn(
        'grid size-8 shrink-0 place-items-center rounded-full text-xs font-semibold tabular-nums',
        active ? 'bg-amber text-ink' : 'bg-white/10 text-white/85',
      )}
    >
      {summary.code}
    </span>
  );
}

function FloorRail({
  summaries,
  active,
  hrefFor,
  onHover,
  className,
}: {
  summaries: FloorSummary[];
  active: FloorSummary | null;
  hrefFor: (id: number) => string;
  onHover: (id: number | null) => void;
  className?: string;
}) {
  // Mỗi dòng cao 44px, cách nhau 10px: thẻ tầng nằm ngay dưới dòng đang chọn
  const index = active ? summaries.findIndex((s) => s.id === active.id) : -1;
  const top = index * 54 + 52;
  return (
    <nav aria-label="Các tầng" className={cn('pointer-events-auto absolute top-1/2 right-5 z-10 -translate-y-1/2 sm:right-8 lg:right-12', className)}>
      <ol className="flex flex-col gap-2.5">
        {summaries.map((s) => {
          const on = active?.id === s.id;
          return (
            <li key={s.id}>
              <Link
                href={hrefFor(s.id)}
                onMouseEnter={() => onHover(s.id)}
                onMouseLeave={() => onHover(null)}
                onFocus={() => onHover(s.id)}
                onBlur={() => onHover(null)}
                className={cn(
                  'flex items-center gap-3 rounded-full py-1.5 pr-4 pl-1.5 text-sm ring-1 backdrop-blur-md transition-[background-color,box-shadow]',
                  on ? 'bg-ink/85 ring-amber' : 'bg-ink/55 ring-white/10 hover:bg-ink/75',
                )}
              >
                <FloorCode summary={s} active={on} />
                <span className="font-medium text-white">{s.name}</span>
                <span className={cn('text-xs', s.isBookable && s.free && s.free.count > 0 ? 'text-teal-300' : 'text-white/50')}>{freeText(s)}</span>
              </Link>
            </li>
          );
        })}
      </ol>
      {/* Thẻ tầng nằm ngoài danh sách và định vị tuyệt đối, để hiện/ẩn thẻ không làm danh sách đổi chiều cao rồi nhảy lên xuống. */}
      {active && (
        <div aria-hidden="true" className="pointer-events-none absolute right-[calc(100%+1rem)] w-72 transition-[top] duration-200" style={{ top }}>
          <FloorCard summary={active} />
        </div>
      )}
    </nav>
  );
}

function FloorCard({ summary: s, href, onClose, compact }: { summary: FloorSummary; href?: string; onClose?: () => void; compact?: boolean }) {
  const price = priceText(s);
  return (
    <div className="rounded-card bg-ink/90 p-5 text-white shadow-[0_24px_60px_-20px_rgba(0,0,0,0.7)] ring-1 ring-white/10 backdrop-blur-md">
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold tracking-[0.2em] text-amber uppercase">
            {s.isRoof ? 'Tầng thượng' : `Tầng ${s.code}`}
            {compact && price && <span className="text-amber/80"> · từ {price}</span>}
          </p>
          <p className="mt-1.5 text-xl font-medium">{s.name}</p>
          {s.description && <p className="mt-1 text-sm text-white/60">{s.description}</p>}
        </div>
        {onClose && (
          <button type="button" onClick={onClose} aria-label="Đóng" className="-mt-1 -mr-1 grid size-9 place-items-center rounded-full text-xl text-white/60 hover:bg-white/10">
            ×
          </button>
        )}
      </div>
      {compact ? (
        <div className="mt-4 flex items-center gap-3">
          <StatusChip summary={s} />
          {href && (
            <Link href={href} className="ml-auto inline-flex h-11 items-center rounded-control bg-amber px-5 font-semibold text-ink hover:bg-amber-hover">
              Xem sơ đồ tầng
            </Link>
          )}
        </div>
      ) : (
        <>
          <div className="mt-4 flex items-center justify-between gap-3 border-t border-white/10 pt-4 text-sm">
            <StatusChip summary={s} />
            {s.free && <span className="text-white/80">{freeText(s)}</span>}
          </div>
          {price && (
            <div className="mt-3 flex items-center justify-between text-sm">
              <span className="text-white/55">Giá</span>
              <span className="font-medium">{s.free && s.free.total > 1 ? `từ ${price}` : price}</span>
            </div>
          )}
          <p className="mt-4 text-sm font-medium text-amber">
            Bấm để mở sơ đồ tầng <span aria-hidden="true">→</span>
          </p>
        </>
      )}
    </div>
  );
}

function StatusChip({ summary: s }: { summary: FloorSummary }) {
  if (!s.isBookable) return <span className="rounded-md bg-white/10 px-2.5 py-1 text-xs font-medium text-white/70">Chỉ xem</span>;
  if (!s.free) return <span className="rounded-md bg-white/10 px-2.5 py-1 text-xs font-medium text-white/70">Đang tải…</span>;
  const free = s.free.count > 0;
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium', free ? 'bg-teal-300/15 text-teal-300' : 'bg-white/10 text-white/70')}>
      <span className={cn('size-1.5 rounded-full', free ? 'bg-teal-300' : 'bg-white/50')} />
      {free ? 'Còn trống' : 'Đã kín'}
    </span>
  );
}

/** Nút Zalo nổi ở góc phải dưới (desktop; điện thoại đã có trong thanh gọi). */
export function ZaloButton() {
  return (
    <a
      href={WEBIE.zalo}
      target="_blank"
      rel="noreferrer"
      className="fixed right-6 bottom-6 z-30 hidden size-14 place-items-center rounded-full bg-ink/90 text-sm font-semibold text-white shadow-raised ring-1 ring-white/15 backdrop-blur hover:bg-navy md:grid"
    >
      Zalo
    </a>
  );
}
