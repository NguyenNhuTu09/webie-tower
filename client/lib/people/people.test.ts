import { describe, expect, it } from 'vitest';
import { alongPath, findPath, GRID_W, makeCamera, sceneKey, walkableGrid, type WorldPoint } from './scene';
import { SCENES } from './scenes.data';
import { Crowd, HELD_TAG, type PersonSpec } from './sim';

function seeded(seed = 1) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

const F02 = SCENES.F02;
const walk = walkableGrid(F02.grid);
const free = (p: WorldPoint) => walk[Math.floor(p[1] * 10) * GRID_W + Math.floor(p[0] * 10)] === 1;

describe('scene', () => {
  it('khoá cảnh lấy từ tên ảnh tầng', () => {
    expect(sceneKey('/webie-tower/floor_F02.webp')).toBe('F02');
    expect(sceneKey('webie-tower/floor_F07H')).toBeNull();
    expect(sceneKey('/webie-tower/floor_F07H.webp')).toBe('F07H');
  });

  it('camera khớp toạ độ ghế trên ảnh tầng 2 (ghế 2-01 ở x = 1737.8)', () => {
    const cam = makeCamera(F02.camera);
    const [x, y] = cam.project(1.0, 3.28, 0.62);
    expect(x).toBeCloseTo(1737.8, 0);
    expect(Math.abs(y - 896)).toBeLessThan(20);
  });

  it('đường đi từ ghế ra quầy nước chỉ rẽ ở ô trống, không xuyên bàn', () => {
    const seat = F02.seats.find((s) => s[6] === 'S8')!;
    const path = findPath(walk, [seat[0], seat[1]], [6.1, 10.4]);
    expect(path.points.length).toBeGreaterThan(3);
    for (const p of path.points.slice(1, -1)) expect(free(p)).toBe(true);
    // Hầu hết quãng đường nằm trên ô trống (chỉ đoạn rời ghế / tới đích là sát vật cản)
    let onFree = 0;
    let total = 0;
    for (let d = 0; d <= path.length; d += 0.05, total++) {
      const q = alongPath(path, d);
      if (free([q.x, q.y])) onFree++;
    }
    expect(onFree / total).toBeGreaterThan(0.85);
  });
});

describe('Crowd', () => {
  const work = (tag: string): PersonSpec => ({ id: tag, seat: F02.seats.find((s) => s[6] === tag)!, mode: 'work' });

  it('người làm việc đứng dậy đi rồi quay về đúng ghế, lặp lại', () => {
    const crowd = new Crowd(F02, walk, [work('S3'), work('S8'), work('S12')], seeded(4));
    const sits = new Map<string, number>();
    const last = new Map<string, string>();
    let walked = false;
    for (let t = 0; t < 400; t += 0.1) {
      crowd.step(0.1);
      for (const p of crowd.people) {
        const pose = p.state?.pose ?? 'hidden';
        if (pose === 'walk') walked = true;
        if (pose === 'sit' && last.get(p.spec.id) !== 'sit') {
          sits.set(p.spec.id, (sits.get(p.spec.id) ?? 0) + 1);
          expect([p.state!.x, p.state!.y]).toEqual([p.spec.seat[0], p.spec.seat[1]]);
        }
        last.set(p.spec.id, pose);
      }
    }
    expect(walked).toBe(true);
    for (const p of crowd.people) expect(sits.get(p.spec.id)).toBeGreaterThanOrEqual(3);
  });

  it('người giữ chỗ luôn có nhãn và ở gần ghế', () => {
    const seat = F02.seats.find((s) => s[6] === 'S5')!;
    const crowd = new Crowd(F02, walk, [{ id: 'h', seat, mode: 'held' }], seeded(2));
    for (let t = 0; t < 60; t += 0.1) {
      crowd.step(0.1);
      const st = crowd.people[0].state!;
      expect(st.tag).toBe(HELD_TAG);
      expect(Math.hypot(st.x - seat[0], st.y - seat[1])).toBeLessThan(1.5);
    }
  });

  it('người họp ngồi yên', () => {
    const seat = SCENES.F07.seats[0];
    const crowd = new Crowd(SCENES.F07, walkableGrid(SCENES.F07.grid), [{ id: 'm', seat, mode: 'meeting' }], seeded(3));
    for (let t = 0; t < 200; t += 0.5) {
      crowd.step(0.5);
      expect(crowd.people[0].state?.pose).toBe('sit');
    }
  });
});
