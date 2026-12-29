import { describe, expect, it } from 'vitest';
import { alongPath, findPath, GRID_W, makeCamera, sceneKey, walkableGrid, type WorldPoint } from './scene';
import { SCENES } from './scenes.data';
import { buildDay, clockLabel, HELD_TAG, nowSecondsVn, stateAt, type FloorBookings } from './timeline';
import { PeopleClock } from './clock';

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

describe('lịch một ngày', () => {
  const seat = (tag: string) => F02.seats.find((s) => s[6] === tag)!;
  const bookings: FloorBookings = {
    seats: [
      { id: 1, seat: seat('S3'), held: false },
      { id: 2, seat: seat('S8'), held: false },
      { id: 3, seat: seat('S5'), held: true },
    ],
    rooms: [],
  };
  const day = buildDay('F02', F02, walk, '2026-12-29', bookings);
  const byId = (id: string) => day.find((tl) => tl.id === id)!;

  it('người đặt chỗ đến buổi sáng, có lúc đi lại, ngồi đúng ghế, tối về', () => {
    const tl = byId('F02_seat1');
    expect(stateAt(tl, 6 * 3600)).toBeNull();
    expect(stateAt(tl, 23 * 3600)).toBeNull();
    let sat = 0;
    let walked = 0;
    for (let t = 9.5 * 3600; t < 16.5 * 3600; t += 30) {
      const st = stateAt(tl, t);
      if (st?.pose === 'sit') {
        sat++;
        expect([st.x, st.y]).toEqual([seat('S3')[0], seat('S3')[1]]);
      }
      if (st?.pose === 'walk') walked++;
    }
    expect(sat).toBeGreaterThan(walked);
    expect(walked).toBeGreaterThan(0);
  });

  it('cùng ngày dựng lại ra cùng một cảnh, ngày khác thì khác', () => {
    const again = buildDay('F02', F02, walk, '2026-12-29', bookings);
    const other = buildDay('F02', F02, walk, '2026-12-30', bookings);
    const t = 10 * 3600 + 1234;
    expect(stateAt(again[0], t)).toEqual(stateAt(day[0], t));
    expect(again[0].segments[0].a).toBe(day[0].segments[0].a);
    expect(other[0].segments[0].a).not.toBe(day[0].segments[0].a);
  });

  it('người giữ chỗ luôn có nhãn và ở gần ghế khi đã tới', () => {
    const tl = byId('F02_seat3');
    const s = seat('S5');
    for (let t = 11 * 3600; t < 19 * 3600; t += 60) {
      const st = stateAt(tl, t)!;
      expect(st.tag).toBe(HELD_TAG);
      expect(Math.hypot(st.x - s[0], st.y - s[1])).toBeLessThan(1.5);
    }
  });

  it('phòng họp chỉ có người trong giờ đã đặt', () => {
    const f07 = SCENES.F07;
    const meeting = buildDay('F07', f07, walkableGrid(f07.grid), '2026-12-29', {
      seats: [],
      rooms: [{ id: 3, planKey: 'F07_MEETING_01', kind: 'meeting', held: false, hours: [10] }],
    });
    expect(meeting.length).toBeGreaterThan(0);
    const present = (t: number) => meeting.filter((tl) => stateAt(tl, t)).length;
    expect(present(9 * 3600)).toBe(0);
    expect(present(10.5 * 3600)).toBe(meeting.length);
    expect(present(11.5 * 3600)).toBe(0);
  });

  it('rooftop và hầm có người nền dù không ai đặt chỗ', () => {
    const rf = buildDay('RF', SCENES.RF, walkableGrid(SCENES.RF.grid), '2026-12-29', { seats: [], rooms: [] });
    expect(rf.some((tl) => tl.id === 'bartender')).toBe(true);
    expect(rf.filter((tl) => stateAt(tl, 19 * 3600)).length).toBeGreaterThan(2);
    const b1 = buildDay('B1', SCENES.B1, walkableGrid(SCENES.B1.grid), '2026-12-29', { seats: [], rooms: [] });
    expect(stateAt(b1[0], 3 * 3600)).not.toBeNull();
  });
});

describe('PeopleClock', () => {
  it('chạy nhanh tiến theo tốc độ và dừng ở cuối ngày', () => {
    const clock = new PeopleClock();
    clock.scrub(8 * 3600);
    clock.setSpeed(300);
    expect(clock.play).toBe(true);
    clock.tick(2);
    expect(clockLabel(clock.sec)).toBe('08:10');
    // Chạy tới cuối ngày thì tự dừng; bấm Chạy lại thì chạy từ 06:00
    clock.scrub(86300);
    clock.tick(10);
    expect(clock.play).toBe(false);
    expect(clock.sec).toBe(86399);
    clock.togglePlay();
    expect(clock.play).toBe(true);
    expect(clock.sec).toBe(6 * 3600);
  });

  it('trực tiếp theo giờ Việt Nam', () => {
    const clock = new PeopleClock();
    clock.scrub(0);
    clock.goLive();
    expect(Math.abs(clock.sec - nowSecondsVn())).toBeLessThan(2);
    expect(clock.speed).toBe(1);
    expect(nowSecondsVn(Date.UTC(2026, 11, 29, 3, 0, 0))).toBe(10 * 3600);
  });
});
