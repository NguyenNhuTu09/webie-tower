'use client';

import { useEffect, useMemo, useRef } from 'react';
import type { PlanPoint, RoomType } from '@/lib/api';
import { decodeDepth, DEPTH_H, DEPTH_W, drawTag, lookOf, makeSprite, type DepthMap, type Sprite } from '@/lib/people/chibi';
import { hash, IMAGE_H, IMAGE_W, makeCamera, walkableGrid, type SceneData } from '@/lib/people/scene';
import { SCENES } from '@/lib/people/scenes.data';
import { Crowd, HELD_TAG, type PersonSpec } from '@/lib/people/sim';

export type SeatSpot = { id: number; point: PlanPoint; held: boolean };
export type RoomSpot = { id: number; planKey: string; type: RoomType; held: boolean };

/** Cảnh người cho ảnh tầng này, nếu có (hiện có cho các tầng Webie Tower F01–F07). */
export function peopleScene(key: string | null): SceneData | null {
  return (key && SCENES[key]) || null;
}

/** Ghép chỗ đã đặt / đang giữ trên sơ đồ với ghế trong cảnh: ghế lẻ theo vị trí trên ảnh, phòng theo plan_key. */
export function peopleSpecs(scene: SceneData, seats: SeatSpot[], rooms: RoomSpot[]): PersonSpec[] {
  const cam = makeCamera(scene.camera);
  const specs: PersonSpec[] = [];
  const workSeats = scene.seats.filter((s) => s[6] !== 'SOCIAL' && !s[6].includes('|'));
  for (const spot of seats) {
    let best = null;
    let bestDistance = 45;
    for (const s of workSeats) {
      const [x, y] = cam.project(s[0], s[1], s[2] + s[3]);
      const d = Math.hypot(x - spot.point[0], y - spot.point[1]);
      if (d < bestDistance) {
        bestDistance = d;
        best = s;
      }
    }
    if (best) specs.push({ id: `seat-${spot.id}`, seat: best, mode: spot.held ? 'held' : 'work' });
  }
  for (const room of rooms) {
    const inRoom = workSeats.filter((s) => s[6] === room.planKey);
    if (inRoom.length === 0) continue;
    if (room.held) {
      specs.push({ id: `room-${room.id}-held`, seat: inRoom[0], mode: 'held' });
      continue;
    }
    const meeting = room.type === 'MEETING' || room.type === 'POD' || room.type === 'HALL';
    // Không phải ghế nào cũng có người: văn phòng ~85%, phòng họp ~80%, ít nhất một người
    const filled = inRoom.filter((_, i) => hash(`${room.planKey}#${i}`) < (meeting ? 0.8 : 0.85));
    (filled.length ? filled : inRoom.slice(0, 1)).forEach((seat, i) => specs.push({ id: `room-${room.id}-${i}`, seat, mode: meeting ? 'meeting' : 'work' }));
  }
  return specs;
}

/**
 * Người kiểu chibi trên sơ đồ tầng (theo demo slot_web_v2): ghế / phòng đã đặt có người ngồi làm việc,
 * thỉnh thoảng đi lấy nước, vào WC, ra cửa sổ, sang trao đổi rồi quay về; chỗ đang giữ có người đứng chờ.
 * Đi theo đường A* tránh bàn ghế, bị bàn / tường phía trước che theo ảnh độ sâu của tầng.
 * Vẽ trên canvas 2000 × 1250 phủ lên ảnh; người dùng bật giảm chuyển động thì chỉ vẽ một khung đứng yên.
 */
export function FloorPeople({ sceneKey, seats, rooms }: { sceneKey: string; seats: SeatSpot[]; rooms: RoomSpot[] }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const scene = SCENES[sceneKey];
  const specs = useMemo(() => (scene ? peopleSpecs(scene, seats, rooms) : []), [scene, seats, rooms]);
  const specKey = specs.map((s) => `${s.id}:${s.mode}`).join('|');

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !scene || specs.length === 0) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const cam = makeCamera(scene.camera);
    const crowd = new Crowd(scene, walkableGrid(scene.grid), specs);
    const looks = new Map(specs.map((s) => [s.id, lookOf(s.id)]));
    const cache = new Map<string, Sprite>();
    const font = getComputedStyle(canvas).fontFamily;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let depth: DepthMap | null = null;
    let frame = 0;
    let last = 0;
    let alive = true;

    const draw = () => {
      ctx.clearRect(0, 0, IMAGE_W, IMAGE_H);
      const visible = crowd.people.filter((p) => p.state).sort((a, b) => cam.project(a.state!.x, a.state!.y, a.state!.b)[1] - cam.project(b.state!.x, b.state!.y, b.state!.b)[1]);
      const tags: [number, number, string, string][] = [];
      for (const person of visible) {
        const st = person.state!;
        const sprite = makeSprite(cam, depth, person.spec.id, looks.get(person.spec.id)!, st, cache);
        ctx.drawImage(sprite.canvas, sprite.x, sprite.y);
        if (st.tag && (st.pose !== 'sit' || st.tag === HELD_TAG)) tags.push([sprite.footX, sprite.tagY, st.tag, st.tag === HELD_TAG ? '#f5a623' : '#2ec4a0']);
      }
      for (const [x, y, text, dot] of tags) drawTag(ctx, x, y, text, dot, font);
    };

    const tick = (now: number) => {
      // Tab ẩn lâu rồi quay lại: không cho người "dịch chuyển tức thời"
      const dt = last ? Math.min(0.25, (now - last) / 1000) : 0;
      last = now;
      crowd.step(dt);
      draw();
      frame = requestAnimationFrame(tick);
    };

    // Ảnh độ sâu để bàn ghế phía trước che người; chưa tải xong thì vẽ không che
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
      if (still) draw();
    };
    img.src = `/webie-tower/depth/${sceneKey}.webp`;

    if (still) draw();
    else frame = requestAnimationFrame(tick);
    return () => {
      alive = false;
      cancelAnimationFrame(frame);
      ctx.clearRect(0, 0, IMAGE_W, IMAGE_H);
    };
    // specKey gom danh sách người: chỉ dựng lại khi người trên tầng thật sự đổi
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [specKey, sceneKey]);

  if (!scene) return null;
  return <canvas ref={canvasRef} width={IMAGE_W} height={IMAGE_H} aria-hidden="true" className="pointer-events-none absolute inset-0 size-full" />;
}
