import { describe, expect, it } from 'vitest';
import type { PlanPoint } from './api/types';
import { createOccupant, insidePolygon, pickTarget, seatFrame, stepOccupant, type WanderArea } from './occupants';

/** Sinh số giả ngẫu nhiên lặp lại được */
function seeded(seed = 1) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

const room: PlanPoint[] = [
  [0, 0],
  [1000, 0],
  [1000, 600],
  [0, 600],
];
const home: PlanPoint = [500, 300];
const area: WanderArea = { r: 20, bounds: room, avoid: [[540, 300]], frame: null };

describe('insidePolygon', () => {
  it('phân biệt điểm trong và ngoài', () => {
    expect(insidePolygon([10, 10], room)).toBe(true);
    expect(insidePolygon([-1, 10], room)).toBe(false);
    expect(insidePolygon([500, 700], room)).toBe(false);
  });
});

describe('pickTarget', () => {
  it('chọn điểm trong phòng, đủ xa chỗ ngồi và không đè ghế khác', () => {
    const rng = seeded(7);
    for (let i = 0; i < 200; i++) {
      const target = pickTarget(home, area, rng);
      expect(insidePolygon(target, room)).toBe(true);
      expect(Math.hypot(target[0] - home[0], target[1] - home[1])).toBeGreaterThanOrEqual(area.r * 2 * 0.55 - 1e-6);
      expect(Math.hypot(target[0] - 540, target[1] - 300)).toBeGreaterThanOrEqual(area.r * 1.3);
    }
  });

  it('ghế sát mép phòng vẫn chỉ đi vào trong phòng', () => {
    const rng = seeded(3);
    const edge: PlanPoint = [5, 5];
    for (let i = 0; i < 100; i++) {
      const target = pickTarget(edge, { ...area, avoid: [] }, rng);
      if (target[0] !== edge[0] + area.r * 1.5) expect(insidePolygon(target, room)).toBe(true);
    }
  });
});

describe('stepOccupant', () => {
  it('ngồi → đứng dậy → đi → về đúng chỗ và ngồi xuống, lặp lại', () => {
    const rng = seeded(11);
    const o = createOccupant(home, rng);
    const seen = new Set<string>();
    let sitAgain = 0;
    let previous = o.phase;
    for (let t = 0; t < 600 && sitAgain < 3; t += 0.05) {
      stepOccupant(o, 0.05, area, rng);
      seen.add(o.phase);
      expect(o.pose).toBeGreaterThanOrEqual(0);
      expect(o.pose).toBeLessThanOrEqual(1);
      if (o.phase === 'sit' && previous === 'sitDown') {
        sitAgain += 1;
        expect(o.pos).toEqual(home);
        expect(o.pose).toBe(0);
      }
      if (o.phase === 'walk') expect(o.pose).toBe(1);
      previous = o.phase;
    }
    expect(sitAgain).toBe(3);
    expect([...seen].sort()).toEqual(['pause', 'sit', 'sitDown', 'standUp', 'walk']);
  });
});

describe('seatFrame', () => {
  // Hai dãy quay mặt vào nhau qua bàn (y = 200 và 260), dãy thứ ba cách một lối đi rộng (y = 400)
  const rowA: PlanPoint[] = [0, 1, 2, 3].map((i) => [100 + i * 60, 200]);
  const rowB: PlanPoint[] = [0, 1, 2, 3].map((i) => [100 + i * 60, 260]);
  const rowC: PlanPoint[] = [0, 1, 2, 3].map((i) => [100 + i * 60, 400]);
  const all = [...rowA, ...rowB, ...rowC];

  it('dãy chạy ngang, lùi ra phía ngược với bàn', () => {
    const a = seatFrame(rowA[1], all, 20, null);
    expect(Math.abs(a!.along[0])).toBeCloseTo(1);
    expect(a!.out[1]).toBeCloseTo(-1);
    const b = seatFrame(rowB[1], all, 20, null);
    expect(b!.out[1]).toBeCloseTo(1);
  });

  it('người đi dọc lối đi, không sang phía bàn', () => {
    const rng = seeded(5);
    const home = rowB[1];
    const frameArea: WanderArea = { r: 20, bounds: room, avoid: all.filter((p) => p !== home), frame: seatFrame(home, all, 20, room) };
    for (let i = 0; i < 100; i++) {
      const target = pickTarget(home, frameArea, rng);
      expect(target[1]).toBeGreaterThan(home[1]);
    }
  });

  it('về đúng chỗ sau khi đi qua lối đi', () => {
    const rng = seeded(9);
    const home = rowA[2];
    const frameArea: WanderArea = { r: 20, bounds: room, avoid: all.filter((p) => p !== home), frame: seatFrame(home, all, 20, room) };
    const o = createOccupant(home, rng);
    let back = 0;
    for (let t = 0; t < 300 && back < 2; t += 0.05) {
      const before = o.phase;
      stepOccupant(o, 0.05, frameArea, rng);
      // Không bao giờ đi xuống phía bàn (y lớn hơn ghế)
      expect(o.pos[1]).toBeLessThanOrEqual(home[1] + 1e-6);
      if (before === 'sitDown' && o.phase === 'sit') {
        back += 1;
        expect(o.pos).toEqual(home);
      }
    }
    expect(back).toBe(2);
  });
});

describe('seatFrame quầy một dãy', () => {
  it('lùi vào phía giữa phòng', () => {
    const bar: PlanPoint[] = [0, 1, 2, 3].map((i) => [900, 100 + i * 60]);
    const frame = seatFrame(bar[1], bar, 20, room);
    expect(frame!.out[0]).toBeCloseTo(-1);
  });
});
