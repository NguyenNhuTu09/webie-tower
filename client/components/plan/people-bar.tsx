'use client';

import { useSyncExternalStore } from 'react';
import { cn } from '@/lib/cn';
import { SPEEDS, type PeopleClock } from '@/lib/people/clock';
import { clockLabel, DAY_SECONDS } from '@/lib/people/timeline';

/**
 * Thanh tùy chọn dưới sơ đồ tầng (theo demo slot_web_v2): bật / tắt người, xem theo giờ thật,
 * kéo tới giờ bất kỳ trong ngày, chạy nhanh 10× / 60× / 300× để xem cả ngày, và số người đang ở tầng.
 */
export function PeopleBar({ clock, place, className }: { clock: PeopleClock; place: string; className?: string }) {
  useSyncExternalStore(clock.subscribe, clock.getSnapshot, clock.getSnapshot);
  const status = !clock.show
    ? ''
    : clock.count > 0
      ? `${clock.count} người đang ở ${place}`
      : `${place} đang trống${clock.live ? ' · bấm Chạy để xem cả ngày' : ''}`;

  return (
    <div
      className={cn(
        'flex flex-wrap items-center gap-x-3 gap-y-2 rounded-control border border-white/10 bg-[#0b1424]/60 px-3.5 py-2.5 text-sm text-white/60',
        className,
      )}
    >
      <label className="flex cursor-pointer items-center gap-2 select-none">
        <input type="checkbox" checked={clock.show} onChange={(e) => clock.setShow(e.target.checked)} className="size-4 accent-amber" />
        Hiện người
      </label>
      <Pill on={clock.live} tone="teal" onClick={() => clock.goLive()} aria-pressed={clock.live}>
        <span className={cn('size-2.5 rounded-full', clock.live ? 'bg-teal-300 shadow-[0_0_0_3px_rgba(94,234,212,.2)]' : 'bg-white/30')} />
        Trực tiếp
      </Pill>
      <input
        type="range"
        min={0}
        max={DAY_SECONDS - 1}
        step={60}
        value={Math.floor(clock.sec)}
        onChange={(e) => clock.scrub(Number(e.target.value))}
        aria-label="Giờ trong ngày"
        aria-valuetext={clockLabel(clock.sec)}
        className="min-w-40 flex-1 accent-amber"
      />
      <b className="min-w-11 text-[15px] text-amber tabular-nums">{clockLabel(clock.sec)}</b>
      <Pill on={false} onClick={() => clock.togglePlay()}>
        {clock.play ? '❚❚ Dừng' : '▶ Chạy'}
      </Pill>
      <span className="flex gap-1">
        {SPEEDS.map((speed) => (
          <Pill key={speed} on={clock.speed === speed} onClick={() => clock.setSpeed(speed)} aria-pressed={clock.speed === speed} compact>
            {speed}×
          </Pill>
        ))}
      </span>
      <span role="status" className="ml-auto text-white/85">
        {status}
      </span>
    </div>
  );
}

function Pill({
  on,
  compact,
  tone = 'amber',
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { on: boolean; compact?: boolean; tone?: 'amber' | 'teal' }) {
  return (
    <button
      type="button"
      className={cn(
        'inline-flex items-center gap-2 rounded-full border transition-colors',
        compact ? 'px-2.5 py-1 text-xs' : 'px-3.5 py-1.5',
        on ? (tone === 'teal' ? 'border-teal-300/60 bg-teal-300/10 text-white' : 'border-amber/70 bg-amber/10 text-white') : 'border-white/10 text-white/80 hover:border-white/30 hover:text-white',
        className,
      )}
      {...props}
    />
  );
}
