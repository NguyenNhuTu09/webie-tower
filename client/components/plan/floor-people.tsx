'use client';

import { useEffect, useMemo, useRef } from 'react';
import type { PlanPoint, RoomType } from '@/lib/api';
import { decodeDepth, DEPTH_H, DEPTH_W, drawTag, lookOf, makeSprite, type DepthMap, type Look, type Sprite } from '@/lib/people/chibi';
import type { PeopleClock } from '@/lib/people/clock';
import { IMAGE_H, IMAGE_W, makeCamera, sceneKey as sceneKeyOf, walkableGrid, type SceneData } from '@/lib/people/scene';
import { SCENES } from '@/lib/people/scenes.data';
import { buildDay, stateAt, type FloorBookings } from '@/lib/people/timeline';

export type SeatSpot = { id: number; point: PlanPoint; held: boolean };
/** Phòng có người: hours = các giờ có người (phòng theo giờ), null = cả ngày */
export type RoomSpot = { id: number; planKey: string; type: RoomType; held: boolean; hours: number[] | null };

/** Cảnh người cho ảnh tầng này, nếu có (các tầng Webie Tower B1–RF, trừ bố trí hội trường gộp). */
export function peopleScene(key: string | null): SceneData | null {
  return (key && SCENES[key]) || null;
}

/** Ảnh tầng này có người chuyển động không (để hiện thanh tùy chọn dưới sơ đồ). */
export function hasPeople(image: string | null | undefined): boolean {
  return !!image && peopleScene(sceneKeyOf(image)) !== null;
}

/** Ghép chỗ đã đặt / đang giữ trên sơ đồ với ghế trong cảnh: ghế lẻ theo vị trí trên ảnh, phòng theo plan_key. */
export function peopleBookings(scene: SceneData, seats: SeatSpot[], rooms: RoomSpot[]): FloorBookings {
  const cam = makeCamera(scene.camera);
  const candidates = scene.seats.filter((s) => /^S\d+$/.test(s[6]));
  const out: FloorBookings = { seats: [], rooms: [] };
  for (const spot of seats) {
    let best = null;
    let bestDistance = 45;
    for (const s of candidates) {
      const [x, y] = cam.project(s[0], s[1], s[2] + s[3]);
      const d = Math.hypot(x - spot.point[0], y - spot.point[1]);
      if (d < bestDistance) {
        bestDistance = d;
        best = s;
      }
    }
    if (best) out.seats.push({ id: spot.id, seat: best, held: spot.held });
  }
  for (const room of rooms) {
    const kind = room.type === 'OFFICE' ? 'office' : room.type === 'POD' ? 'pod' : 'meeting';
    out.rooms.push({ id: room.id, planKey: room.planKey, kind, held: room.held, hours: room.hours });
  }
  return out;
}

/**
 * Người kiểu chibi trên sơ đồ tầng (theo demo slot_web_v2), theo lịch cả ngày: người đặt chỗ đến làm,
 * đi lấy nước, vào WC, ra cửa sổ, sang trao đổi, ăn trưa, rồi về; phòng họp có người trong giờ đã đặt;
 * chỗ đang giữ có người đứng chờ. Giờ đang xem lấy từ `clock` (giờ thật hoặc kéo / chạy nhanh ở thanh dưới sơ đồ).
 * Đi theo đường A* tránh bàn ghế, bị bàn / tường phía trước che theo ảnh độ sâu của tầng.
 */
export function FloorPeople({
  sceneKey,
  date,
  seats,
  rooms,
  clock,
}: {
  sceneKey: string;
  date: string;
  seats: SeatSpot[];
  rooms: RoomSpot[];
  clock: PeopleClock;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const scene = SCENES[sceneKey];
  const bookings = useMemo(() => (scene ? peopleBookings(scene, seats, rooms) : null), [scene, seats, rooms]);
  const bookingKey = bookings
    ? JSON.stringify([bookings.seats.map((s) => [s.id, s.held, s.seat[6]]), bookings.rooms.map((r) => [r.id, r.held, r.hours])])
    : '';

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !scene || !bookings) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const cam = makeCamera(scene.camera);
    const people = buildDay(sceneKey, scene, walkableGrid(scene.grid), date, bookings);
    const looks = new Map<string, Look>(people.map((tl) => [tl.id, lookOf(tl.id, tl.role)]));
    const cache = new Map<string, Sprite>();
    const font = getComputedStyle(canvas).fontFamily;
    // Giảm chuyển động: không vẽ từng bước, chỉ cập nhật vài giây một lần
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let depth: DepthMap | null = null;
    let frame = 0;
    let last = 0;
    let lastDraw = 0;
    let alive = true;

    const draw = () => {
      ctx.clearRect(0, 0, IMAGE_W, IMAGE_H);
      if (!clock.show) {
        clock.setCount(0);
        return;
      }
      const items = [];
      for (const tl of people) {
        const st = stateAt(tl, clock.sec);
        if (st) items.push({ tl, st, y: cam.project(st.x, st.y, st.b)[1] });
      }
      items.sort((a, b) => a.y - b.y);
      const tags: [number, number, string, string][] = [];
      for (const { tl, st } of items) {
        const look = looks.get(tl.id)!;
        const sprite = makeSprite(cam, depth, tl.id, look, st, cache);
        ctx.drawImage(sprite.canvas, sprite.x, sprite.y);
        const label = st.tag ?? look.label;
        if (label && (st.pose !== 'sit' || tl.role)) tags.push([sprite.footX, sprite.tagY, label, look.tag]);
      }
      for (const [x, y, text, dot] of tags) drawTag(ctx, x, y, text, dot, font);
      clock.setCount(items.length);
    };

    const tick = (now: number) => {
      const dt = last ? Math.min(0.25, (now - last) / 1000) : 0;
      last = now;
      clock.tick(dt, now);
      if (!still || now - lastDraw > 4000 || !clock.live) {
        lastDraw = now;
        draw();
      }
      frame = requestAnimationFrame(tick);
    };

    const img = new Image();
    img.onload = () => {
      if (!alive) return;
      const off = document.createElement('canvas');
      off.width = DEPTH_W;
      off.height = DEPTH_H;
      const octx = off.getContext('2d', { willReadFrequently: true })!;
      octx.drawImage(img, 0, 0);
      depth = decodeDepth(octx.getImageData(0, 0, DEPTH_W, DEPTH_H).data);
      cache.clear();
    };
    img.src = `/webie-tower/depth/${sceneKey}.webp`;

    frame = requestAnimationFrame(tick);
    return () => {
      alive = false;
      cancelAnimationFrame(frame);
      ctx.clearRect(0, 0, IMAGE_W, IMAGE_H);
    };
    // bookingKey gom danh sách chỗ: chỉ dựng lại lịch khi chỗ đặt thật sự đổi
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bookingKey, sceneKey, date, clock]);

  if (!scene) return null;
  return <canvas ref={canvasRef} width={IMAGE_W} height={IMAGE_H} aria-hidden="true" className="pointer-events-none absolute inset-0 size-full" />;
}
