/* eslint-disable @next/next/no-img-element -- ảnh phối cảnh tầng là file tĩnh /webie-tower/..., không đi qua loader Cloudinary */
'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { FacadeMap } from '@/components/plan/facade-map';
import { Reveal } from '@/components/reveal';
import type { BuildingDetail, Floor } from '@/lib/api';
import { cn } from '@/lib/cn';
import { planImageUrl } from '@/lib/plan';
import { HOLD_MINUTES } from '@/lib/site-content';
import { compactVnd, UNIT_SHORT, type FloorSummary } from '@/lib/tower';
import { freeText, priceText, useBuilding, useSummaries } from './home-hero';

const floorHref = (buildingId: number, floorId: number) => `/buildings/${buildingId}/floors/${floorId}`;

function prefersReducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Số đếm lên từ 0 khi cuộn tới (khoảng 1,2 giây); bật "giảm chuyển động" thì hiện ngay số cuối. */
function CountUp({ value, format = String }: { value: number; format?: (n: number) => string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [shown, setShown] = useState<number | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let frame = 0;
    if (prefersReducedMotion()) {
      frame = requestAnimationFrame(() => setShown(value));
      return () => cancelAnimationFrame(frame);
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        const start = performance.now();
        const tick = (now: number) => {
          const t = Math.min(1, (now - start) / 1200);
          const eased = 1 - Math.pow(1 - t, 3);
          setShown(Math.round(value * eased));
          if (t < 1) frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);
      },
      { threshold: 0.4 },
    );
    observer.observe(el);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [value]);

  return (
    <span ref={ref} className="tabular-nums">
      {format(shown ?? 0)}
    </span>
  );
}

/** Giá ghế/phòng thấp nhất theo ngày (hoặc đơn vị nhỏ nhất có bán) trong cả tòa. */
function lowestDayPrice(summaries: FloorSummary[]) {
  const prices = summaries.flatMap((s) => (s.priceFrom ? [s.priceFrom] : []));
  const day = prices.filter((p) => p.unit === 'DAY');
  const pool = day.length > 0 ? day : prices;
  return pool.length > 0 ? pool.reduce((a, b) => (b.amount < a.amount ? b : a)) : null;
}

/** Dải số liệu nền tối: quy mô và giá thật của tòa, số to màu hổ phách đếm lên khi cuộn tới. */
export function LiveStatsBand() {
  const building = useBuilding();
  const { summaries, stats } = useSummaries(building);
  const price = lowestDayPrice(summaries);
  const floors = summaries.filter((s) => s.isBookable).length;
  const roomTotal = stats ? stats.meetingRooms.total + stats.offices.total : 0;

  // Hero đã có số chỗ trống; dải này nói quy mô và giá của tòa
  const items = [
    {
      key: 'floors',
      value: floors > 0 ? <CountUp value={floors} /> : null,
      suffix: ' tầng',
      label: 'có chỗ cho thuê, từ box họp ở sảnh đến hội trường',
    },
    {
      key: 'desks',
      value: stats ? <CountUp value={stats.desks.total} /> : null,
      suffix: ' ghế',
      label: `hot desk chọn đúng chỗ trên sơ đồ, cùng ${roomTotal} phòng họp và văn phòng`,
    },
    {
      key: 'price',
      value: price ? <CountUp value={price.amount} format={compactVnd} /> : null,
      suffix: price ? `/${UNIT_SHORT[price.unit]}` : '',
      label: 'giá thuê thấp nhất, thanh toán online, có hóa đơn ngay',
    },
    {
      key: 'hold',
      value: building ? <CountUp value={HOLD_MINUTES} /> : null,
      suffix: ' phút',
      label: 'giữ chỗ cho riêng bạn trong lúc thanh toán',
    },
  ];

  return (
    <section aria-label="Webie Tower lúc này" className="theme-night dusk-glow border-y border-line bg-warm-white">
      <div className="mx-auto w-full max-w-7xl px-5 py-12 sm:px-8 lg:px-12 lg:py-16">
        <p className="flex items-center gap-2 text-sm text-white/60">
          <span className="relative flex size-2">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-teal-300 opacity-60 motion-reduce:hidden" />
            <span className="relative inline-flex size-2 rounded-full bg-teal-300" />
          </span>
          Số liệu và giá lấy trực tiếp từ hệ thống đặt chỗ
        </p>
        <dl className="mt-8 grid grid-cols-2 gap-x-6 gap-y-10 lg:grid-cols-4">
          {items.map((item, i) => (
            <Reveal key={item.key} delay={i * 90} className="border-l border-white/15 pl-5">
              <dt className="sr-only">{item.label}</dt>
              <dd className="font-display text-5xl leading-none font-medium text-amber sm:text-6xl">
                {item.value ?? <span className="inline-block h-12 w-24 animate-pulse rounded-md bg-white/10" />}
                <span className="text-2xl text-white/45 sm:text-3xl">{item.value ? item.suffix : ''}</span>
              </dd>
              <dd aria-hidden="true" className="mt-3 max-w-[16rem] text-sm text-white/65">
                {item.label}
              </dd>
            </Reveal>
          ))}
        </dl>
      </div>
    </section>
  );
}

/** Tầng có ảnh phối cảnh, từ trên xuống, ghép với tóm tắt (chỗ trống, giá). */
function tourFloors(building: BuildingDetail | null, summaries: FloorSummary[]) {
  if (!building) return [];
  const byId = new Map(summaries.map((s) => [s.id, s]));
  return [...building.floors]
    .filter((f) => f.photos.length > 0 && byId.has(f.id))
    .sort((a, b) => b.floorNumber - a.floorNumber)
    .map((floor) => ({ floor, summary: byId.get(floor.id)! }));
}

/**
 * Đi một vòng qua từng tầng khi cuộn: mặt tiền đứng yên bên trái (màn hình lớn) và tô sáng tầng đang xem,
 * bên phải mỗi tầng một khung với số tầng lớn, ảnh thật, chỗ trống, giá và nút mở sơ đồ.
 */
export function FloorTour() {
  const router = useRouter();
  const building = useBuilding();
  const { summaries } = useSummaries(building);
  const list = tourFloors(building, summaries);
  const [activeId, setActiveId] = useState<number | null>(null);
  const [hoverId, setHoverId] = useState<number | null>(null);
  const [zoomingId, setZoomingId] = useState<number | null>(null);
  const listRef = useRef<HTMLOListElement>(null);
  const count = list.length;

  useEffect(() => {
    const root = listRef.current;
    if (!root || count === 0) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const hit = entries.find((e) => e.isIntersecting);
        if (hit) setActiveId(Number((hit.target as HTMLElement).dataset.floorId));
      },
      { rootMargin: '-45% 0px -45% 0px' },
    );
    root.querySelectorAll<HTMLElement>('[data-floor-id]').forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [count]);

  if (!building || count === 0) return null;
  const current = activeId ?? list[0].floor.id;

  function open(floor: Floor) {
    setZoomingId(floor.id);
    window.setTimeout(() => router.push(floorHref(building!.id, floor.id)), prefersReducedMotion() ? 0 : 450);
  }

  function scrollTo(floor: Floor) {
    document.getElementById(`tang-${floor.id}`)?.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'center' });
  }

  return (
    <section id="tung-tang" className="scroll-mt-20 bg-warm-white">
      <div className="mx-auto w-full max-w-7xl px-5 py-14 sm:px-8 lg:px-12 lg:py-20">
        <Reveal className="max-w-3xl space-y-3">
          <h2 className="text-2xl font-semibold text-balance text-navy sm:text-3xl">Đi một vòng qua từng tầng</h2>
          <p className="text-muted">Cuộn xuống để xem mỗi tầng có gì, còn bao nhiêu chỗ và giá từ bao nhiêu. Bấm vào tầng trên mặt tiền để nhảy tới.</p>
        </Reveal>

        <div className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-14">
          <div className="hidden lg:block">
            <div className="dusk-glow sticky top-24 rounded-card bg-ink p-5">
              {building.facade && (
                <FacadeMap
                  facade={building.facade}
                  floors={building.floors}
                  hoveredId={hoverId ?? current}
                  zoomingId={zoomingId}
                  onHover={setHoverId}
                  onOpen={(floor) => (list.some((t) => t.floor.id === floor.id) ? scrollTo(floor) : open(floor))}
                  alt={`Mặt tiền ${building.name}`}
                  className="mx-auto max-h-[calc(100vh-11rem)] w-auto [&_img]:max-h-[calc(100vh-11rem)] [&_img]:w-auto"
                />
              )}
              <p className="mt-3 text-center text-sm text-white/60">
                Đang xem: <span className="font-semibold text-amber">{list.find((t) => t.floor.id === current)?.floor.name}</span>
              </p>
            </div>
          </div>

          <ol ref={listRef} className="flex flex-col gap-16 lg:gap-24">
            {list.map(({ floor, summary }) => {
              const photo = floor.photos[0];
              const active = floor.id === current;
              const price = priceText(summary);
              return (
                <li key={floor.id} id={`tang-${floor.id}`} data-floor-id={floor.id} className="scroll-mt-28 lg:flex lg:min-h-[70vh] lg:flex-col lg:justify-center">
                  <div className="flex items-end gap-5">
                    <span
                      aria-hidden="true"
                      className={cn(
                        'font-display text-7xl leading-none font-semibold tracking-tight transition-colors duration-500 sm:text-8xl',
                        active ? 'text-amber' : 'text-navy-100',
                      )}
                    >
                      {summary.code}
                    </span>
                    <div className="pb-2">
                      <p className="text-sm text-muted">{summary.isRoof ? 'Tầng thượng' : `Tầng ${summary.code}`}</p>
                      <h3 className="text-xl font-semibold text-navy sm:text-2xl">{floor.name}</h3>
                    </div>
                  </div>
                  <div className="relative mt-5 aspect-[3/2] overflow-hidden rounded-card bg-navy-50 shadow-card">
                    <img
                      src={planImageUrl(photo.image, 1200)}
                      alt={photo.caption ?? floor.name}
                      loading="lazy"
                      className={cn('size-full object-cover transition-transform duration-700', active && 'scale-[1.03]')}
                    />
                    <span className="absolute top-3 left-3 rounded-md bg-ink/80 px-2.5 py-1 text-sm font-medium text-white backdrop-blur">
                      {freeText(summary)}
                    </span>
                  </div>
                  {floor.description && <p className="mt-4 max-w-xl text-muted">{floor.description}</p>}
                  <div className="mt-4 flex flex-wrap items-center gap-3">
                    {price && (
                      <span className="rounded-md bg-amber-50 px-2.5 py-1 text-sm font-semibold text-amber-deep ring-1 ring-amber/30">Từ {price}</span>
                    )}
                    {floor.amenities.slice(0, 3).map((a) => (
                      <span key={a} className="rounded-md bg-white px-2.5 py-1 text-sm text-ink/75 ring-1 ring-ink/[0.06]">
                        {a}
                      </span>
                    ))}
                    <Link href={floorHref(building.id, floor.id)} className="ml-auto text-sm font-semibold text-teal hover:underline">
                      {floor.isBookable ? 'Xem sơ đồ và đặt chỗ →' : 'Xem tầng →'}
                    </Link>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}

/** Dải ảnh phối cảnh tràn viền, cuộn ngang, có nút trái/phải. */
export function PhotoStrip() {
  const building = useBuilding();
  const { summaries } = useSummaries(building);
  const trackRef = useRef<HTMLUListElement>(null);
  if (!building) return null;

  const codes = new Map(summaries.map((s) => [s.id, s]));
  const seen = new Set<string>();
  const photos = [...building.floors]
    .sort((a, b) => a.floorNumber - b.floorNumber)
    .flatMap((floor) => floor.photos.map((photo) => ({ floor, photo })))
    .filter(({ photo }) => (seen.has(photo.image) ? false : (seen.add(photo.image), true)));
  if (photos.length === 0) return null;

  function scroll(dir: 1 | -1) {
    const track = trackRef.current;
    if (!track) return;
    track.scrollBy({ left: dir * track.clientWidth * 0.8, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
  }

  const arrow = 'grid size-11 place-items-center rounded-full ring-1 ring-white/25 text-white/85 transition-colors hover:bg-amber hover:text-ink hover:ring-amber';

  return (
    <section aria-labelledby="mot-vong" className="theme-night dusk-glow overflow-hidden border-y border-line bg-warm-white">
      <div className="mx-auto flex w-full max-w-7xl flex-wrap items-end justify-between gap-4 px-5 pt-14 sm:px-8 lg:px-12 lg:pt-20">
        <div className="max-w-2xl space-y-3">
          <h2 id="mot-vong" className="text-2xl font-semibold text-white sm:text-3xl">
            Một vòng quanh <em className="font-normal text-amber italic">Webie Tower</em>
          </h2>
          <p className="text-white/65">Ảnh phối cảnh của từng tầng, từ sảnh lễ tân lên tới sân thượng.</p>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={() => scroll(-1)} aria-label="Ảnh trước" className={arrow}>
            <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={1.8} className="size-5" aria-hidden="true">
              <path d="M12 5l-5 5 5 5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          <button type="button" onClick={() => scroll(1)} aria-label="Ảnh tiếp" className={arrow}>
            <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={1.8} className="size-5" aria-hidden="true">
              <path d="M8 5l5 5-5 5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </div>
      </div>
      <ul
        ref={trackRef}
        className="mt-8 flex snap-x snap-mandatory scroll-pl-5 gap-4 overflow-x-auto scroll-smooth px-5 pb-14 [scrollbar-width:none] sm:scroll-pl-8 sm:px-8 lg:scroll-pl-[max(3rem,calc((100vw-80rem)/2+3rem))] lg:px-[max(3rem,calc((100vw-80rem)/2+3rem))] lg:pb-20"
      >
        {photos.map(({ floor, photo }) => {
          const s = codes.get(floor.id);
          return (
            <li key={photo.image} className="w-[82vw] shrink-0 snap-start sm:w-[28rem] lg:w-[34rem]">
              <Link href={floorHref(building.id, floor.id)} className="zoom-on-hover group block">
                <div className="relative aspect-[3/2] overflow-hidden rounded-card bg-white/5">
                  <img src={planImageUrl(photo.image, 1100)} alt={photo.caption ?? floor.name} loading="lazy" className="size-full object-cover" />
                  {s && (
                    <span className="absolute top-3 left-3 grid h-8 min-w-10 place-items-center rounded-full bg-ink/80 px-2 text-sm font-semibold text-amber backdrop-blur">
                      {s.code}
                    </span>
                  )}
                </div>
                <p className="mt-3 text-white/85 group-hover:text-amber">{photo.caption ?? floor.name}</p>
                <p className="text-sm text-white/50">{floor.name}</p>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
