import { alongPath, findPath, hash, WALK_SPEED, type Path, type SceneData, type SceneSeat, type WorldPoint } from './scene';

/**
 * Lịch một ngày của từng người trên một tầng, theo bản demo slot_web_v2: ai đến lúc nào, đi đâu, về lúc nào.
 * Dựng sẵn cả ngày (00:00–24:00, tính bằng giây) rồi tra trạng thái theo giờ đang xem, nên kéo thanh trượt
 * tới lui đều ra cùng một cảnh. Nhịp đi lại tính theo giây thật (ngồi 10–26 giây rồi đứng dậy đi đâu đó)
 * để người luôn chuyển động khi xem ở tốc độ thường. Ngẫu nhiên nhưng cố định theo ngày + người (hash), tải lại vẫn giống.
 *
 * Người có từ dữ liệu đặt chỗ của app (ghế / phòng đã đặt, đang giữ); người "nền" (lễ tân, khách vãng lai,
 * khách rooftop, bartender, bảo vệ hầm) theo kịch bản cố định của demo cho các tầng Webie Tower.
 */
export type Role = 'staff' | 'guard' | 'bar' | 'held' | null;

export type PersonState = {
  pose: 'sit' | 'stand' | 'walk';
  x: number;
  y: number;
  /** Độ cao sàn */
  b: number;
  dir: WorldPoint;
  /** Quãng đã đi trong đoạn đi hiện tại (m), cho nhịp bước chân */
  dist: number;
  tag: string | null;
};

type SeatPose = { x: number; y: number; b: number; fx: number; fy: number };

type Segment =
  | { a: number; b: number; type: 'walk'; path: Path; tag: string }
  | { a: number; b: number; type: 'sit'; seat: SeatPose; tag?: string }
  | { a: number; b: number; type: 'stand'; x: number; y: number; dir: WorldPoint; tag: string };

export const HELD_TAG = 'Đang giữ chỗ';
export const DAY_SECONDS = 86400;

/** Dựng lịch cho một người: các hàm nối tiếp nhau, mỗi hàm đẩy thời gian t lên. */
export class Timeline {
  readonly segments: Segment[] = [];
  t = 0;
  pos: WorldPoint = [0, 0];

  constructor(
    readonly id: string,
    readonly role: Role,
    /** Độ cao sàn khi đi lại (vd. sân khấu) */
    readonly base: number,
    private readonly route: (a: WorldPoint, b: WorldPoint) => Path,
  ) {}

  at(t: number, pos: WorldPoint) {
    this.t = t;
    this.pos = pos;
    return this;
  }
  walk(to: WorldPoint, tag: string) {
    const path = this.route(this.pos, to);
    const d = path.length / WALK_SPEED;
    if (path.length > 0.05) this.segments.push({ a: this.t, b: this.t + d, type: 'walk', path, tag });
    this.t += d;
    this.pos = to;
    return this;
  }
  sit(until: number, seat: SeatPose, tag?: string) {
    if (until > this.t) this.segments.push({ a: this.t, b: until, type: 'sit', seat, tag });
    this.t = Math.max(this.t, until);
    return this;
  }
  stand(duration: number, dir: WorldPoint, tag: string) {
    this.segments.push({ a: this.t, b: this.t + duration, type: 'stand', x: this.pos[0], y: this.pos[1], dir, tag });
    this.t += duration;
    return this;
  }
  hide(duration: number) {
    this.t += duration;
    return this;
  }
}

/** Trạng thái của một người ở giây t trong ngày; null = không có mặt (chưa đến, đã về, đang khuất). */
export function stateAt(tl: Timeline, t: number): PersonState | null {
  // Các đoạn nối tiếp nhau theo thời gian: tìm nhị phân đoạn cuối cùng bắt đầu trước t
  const segs = tl.segments;
  let lo = 0;
  let hi = segs.length - 1;
  let found = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (segs[mid].a <= t) {
      found = mid;
      lo = mid + 1;
    } else hi = mid - 1;
  }
  const s = found >= 0 ? segs[found] : null;
  if (!s || t >= s.b) return null;
  if (s.type === 'walk') {
    const dist = (t - s.a) * WALK_SPEED;
    const q = alongPath(s.path, dist);
    return { pose: 'walk', x: q.x, y: q.y, b: tl.base, dir: q.dir, dist, tag: s.tag };
  }
  if (s.type === 'sit') return { pose: 'sit', x: s.seat.x, y: s.seat.y, b: s.seat.b, dir: [s.seat.fx, s.seat.fy], dist: 0, tag: s.tag ?? null };
  return { pose: 'stand', x: s.x, y: s.y, b: tl.base, dir: s.dir, dist: 0, tag: s.tag };
}

/** Chỗ đã đặt / đang giữ trên tầng, đã ghép với ghế trong cảnh. */
export type FloorBookings = {
  /** Ghế lẻ (hot desk) */
  seats: { id: number; seat: SceneSeat; held: boolean }[];
  /** Phòng thuê nguyên phòng; hours = các giờ có người (phòng theo giờ), null = cả ngày */
  rooms: { id: number; planKey: string; kind: 'office' | 'meeting' | 'pod'; held: boolean; hours: number[] | null }[];
};

type Dest = { name: string; to: WorldPoint; face: WorldPoint | null };
type WorkerOptions = {
  role?: Role;
  dests?: SceneData['dests'] | null;
  every?: [number, number];
  noLunch?: boolean;
  noLeave?: boolean;
  spawn?: WorldPoint;
  out?: WorldPoint;
  inTag?: string;
  outTag?: string;
};

const pad2 = (n: number) => String(n).padStart(2, '0');
const seatPose = (s: SceneSeat): SeatPose => ({ x: s[0], y: s[1], b: s[2], fx: s[4], fy: s[5] });

/** Dựng lịch cả ngày cho mọi người trên tầng. */
export function buildDay(key: string, scene: SceneData, walk: Uint8Array, date: string, bookings: FloorBookings): Timeline[] {
  const paths = new Map<string, Path>();
  const route = (a: WorldPoint, b: WorldPoint) => {
    const k = `${a[0].toFixed(2)},${a[1].toFixed(2)}|${b[0].toFixed(2)},${b[1].toFixed(2)}`;
    let p = paths.get(k);
    if (!p) {
      p = findPath(walk, a, b);
      paths.set(k, p);
    }
    return p;
  };
  const rngOf = (seed: string) => {
    let i = 0;
    return () => hash(`${seed}#${i++}`);
  };
  const working: SceneSeat[] = [];
  const timeline = (id: string, role: Role, base = 0) => new Timeline(id, role, base, route);

  const pickDest = (dests: SceneData['dests'], r: () => number, self: SceneSeat): Dest | null => {
    let x = r();
    for (const d of dests) {
      x -= d.weight;
      if (x > 0) continue;
      if (d.to) return { name: d.name, to: d.to, face: d.face };
      // Trao đổi: sang đứng trước chỗ một người khác cùng khu
      const others = working.filter((o) => o !== self && unitOf(o) === unitOf(self));
      const o = others[Math.floor(r() * others.length)];
      if (!o) return null;
      const below = o[1] > self[1];
      return { name: d.name, to: [o[0] - o[4] * 0.05, o[1] + (below ? -0.62 : 0.62)], face: [0, below ? 1 : -1] };
    }
    return null;
  };

  /** Một người làm việc ở ghế từ giờ đến A tới giờ về Lv: đến, ngồi, thỉnh thoảng đi đâu đó, ăn trưa, về. */
  const worker = (seat: SceneSeat, id: string, arrive: number, leave: number, opt: WorkerOptions = {}) => {
    const r = rngOf(date + id);
    const home: WorldPoint = [seat[0], seat[1]];
    const pose = seatPose(seat);
    const tl = timeline(id, opt.role ?? null, seat[2]);
    tl.at(arrive, opt.spawn ?? scene.spawn).walk(home, opt.inTag ?? 'Đến làm');
    let t = arrive + 20 + r() * 60;
    const lunch = opt.noLunch || r() >= 0.45 ? null : (() => {
      const start = 43200 + r() * 1500;
      return [start, start + 2400 + r() * 1200] as const;
    })();
    const every = opt.every ?? [10, 16];
    while (t < leave - 600) {
      if (lunch && t >= lunch[0] - 300 && t < lunch[1]) {
        tl.sit(lunch[0], pose).walk(scene.spawn, 'Đi ăn trưa').hide(lunch[1] - tl.t).walk(home, 'Ăn trưa xong');
        t = tl.t + 300;
        continue;
      }
      const dests = opt.dests === null ? null : (opt.dests ?? scene.dests);
      const d = dests ? pickDest(dests, r, seat) : null;
      tl.sit(t, pose);
      if (d) {
        tl.walk(d.to, `→ ${d.name}`);
        if (d.face) tl.stand(4 + r() * 5, d.face, d.name);
        else tl.hide(4 + r() * 4);
        tl.walk(home, 'Quay lại chỗ');
      }
      t = tl.t + every[0] + r() * every[1];
    }
    tl.sit(leave, pose);
    if (!opt.noLeave) tl.walk(opt.out ?? scene.spawn, opt.outTag ?? 'Về');
    return tl;
  };

  /** Người đang giữ chỗ: đến, đứng cạnh ghế xem, ngồi thử, lại đứng lên... cho tới khi về. */
  const holder = (seat: SceneSeat, id: string, from: number, to: number) => {
    const r = rngOf(date + id);
    const face: WorldPoint = [seat[4], seat[5]];
    const beside: WorldPoint = [seat[0] - face[0] * 0.55, seat[1] - face[1] * 0.55];
    const tl = timeline(id, 'held', seat[2]);
    tl.at(from, scene.spawn).walk(beside, HELD_TAG);
    while (tl.t < to - 30) {
      tl.stand(5 + r() * 3, face, HELD_TAG)
        .walk([seat[0], seat[1]], HELD_TAG)
        .sit(tl.t + 4 + r() * 2, seatPose(seat), HELD_TAG)
        .walk(beside, HELD_TAG);
    }
    tl.walk(scene.spawn, 'Về');
    return tl;
  };

  const list: Timeline[] = [];
  const day = (id: string, lo = 27000, span = 6000) => lo + hash(`${date}${id}a`) * span;
  const leaveAt = (id: string) => 61200 + hash(`${date}${id}l`) * 7200;
  const workSeats = scene.seats.filter((s) => s[6] !== 'SOCIAL' && !s[6].includes('|') && !['REC', 'LOUNGE', 'RF', 'STAGE'].includes(s[6]));

  // Ai ngồi làm cả ngày: để "Trao đổi" chỉ sang chỗ người có mặt
  for (const b of bookings.seats) if (!b.held) working.push(b.seat);
  for (const room of bookings.rooms) if (room.kind === 'office' && !room.held) working.push(...workSeats.filter((s) => s[6] === room.planKey));

  for (const b of bookings.seats) {
    const id = `${key}_seat${b.id}`;
    list.push(b.held ? holder(b.seat, id, day(id, 30600, 7200), 72000) : worker(b.seat, id, day(id), leaveAt(id)));
  }

  for (const room of bookings.rooms) {
    const seats = workSeats.filter((s) => s[6] === room.planKey);
    if (seats.length === 0) continue;
    const hours = room.hours ?? Array.from({ length: 12 }, (_, i) => 8 + i);
    if (room.held) {
      const id = `${key}_room${room.id}_held`;
      list.push(holder(seats[0], id, Math.min(...hours) * 3600, (Math.max(...hours) + 1) * 3600));
      continue;
    }
    if (room.kind === 'office') {
      seats.forEach((s, i) => {
        const id = `${room.planKey}_${i}`;
        if (hash(id) < 0.9) list.push(worker(s, id, day(id), leaveAt(id)));
      });
    } else if (room.kind === 'meeting') {
      for (const h of hours)
        seats.forEach((s, i) => {
          const id = `${room.planKey}_${i}_${h}`;
          if (hash(date + id) < 0.8)
            list.push(
              worker(s, id, h * 3600 - 120 + hash(`${date}${id}a`) * 420, h * 3600 + 3300 - hash(`${date}${id}l`) * 240, {
                dests: null,
                noLunch: true,
                inTag: 'Đi họp',
                outTag: 'Họp xong',
              }),
            );
        });
    } else {
      for (const h of hours)
        seats.forEach((s, i) => {
          const id = `${room.planKey}_${i}_${h}`;
          list.push(
            worker(s, id, h * 3600 - 60 + hash(date + id) * 300, h * 3600 + 3300, {
              dests: null,
              noLunch: true,
              inTag: 'Vào box họp',
              outTag: 'Ra về',
              out: scene.spawn,
            }),
          );
        });
    }
  }

  list.push(...ambient(key, scene, date, timeline, worker, rngOf));
  return list;
}

/** Khu của ghế: các ghế hot desk ("S0", "S1"...) chung một khu, còn lại theo mã phòng. */
const unitOf = (seat: SceneSeat) => (/^S\d+$/.test(seat[6]) ? 'HOT_DESK' : seat[6]);

/** Người "nền" theo kịch bản demo: lễ tân + khách ở sảnh F01, khách / nhân viên quầy ở rooftop, bảo vệ hầm B1. */
function ambient(
  key: string,
  scene: SceneData,
  date: string,
  timeline: (id: string, role: Role, base?: number) => Timeline,
  worker: (seat: SceneSeat, id: string, arrive: number, leave: number, opt?: WorkerOptions) => Timeline,
  rngOf: (seed: string) => () => number,
): Timeline[] {
  const list: Timeline[] = [];
  if (key === 'F01') {
    const rec = scene.seats.find((s) => s[6] === 'REC');
    if (rec)
      list.push(
        worker(rec, 'rec', 27000, 64800, {
          role: 'staff',
          spawn: [1.2, 11.95],
          dests: [
            { name: 'Máy in', to: [6.15, 8.35], face: [1, 0], weight: 0.6 },
            { name: 'Pantry', to: [4.8, 11.95], face: null, weight: 0.4 },
          ],
          every: [30, 40],
          noLunch: true,
          inTag: 'Vào ca',
          outTag: 'Hết ca',
        }),
      );
    const lounge = scene.seats.filter((s) => s[6] === 'LOUNGE');
    for (let t = 28800; t < 64800; t += 90) {
      const id = `v${t}`;
      if (hash(date + id) > 0.7) continue;
      const a = t + hash(`${date}${id}o`) * 60;
      const r = rngOf(date + id);
      const v = timeline(id, null);
      v.at(a, [2.5, 4.35]).walk([4.7, 6.9], 'Gặp lễ tân').stand(8 + r() * 8, [1, 0], 'Gặp lễ tân');
      if (r() < 0.6 || lounge.length === 0) v.walk([1.2, 11.95], '→ Thang máy');
      else {
        const lg = lounge[Math.floor(r() * lounge.length)];
        v.walk([lg[0], lg[1]], 'Chờ ở lounge')
          .sit(v.t + 30 + r() * 60, seatPose(lg))
          .walk([1.2, 11.95], '→ Thang máy');
      }
      list.push(v);
    }
  } else if (key === 'B1') {
    const g = timeline('guard', 'guard');
    const waypoints: WorldPoint[] = [
      [3.0, 9.5],
      [2.75, 4.2],
      [2.75, 9.5],
      [4.6, 9.9],
    ];
    for (let t = 0; t < DAY_SECONDS; t += 300) {
      g.at(t, [6.2, 9.0]);
      for (const p of waypoints) g.walk(p, 'Đi tuần');
      g.walk([6.2, 9.0], 'Đi tuần').stand(Math.max(1, 300 - (g.t - t) - 1), [-1, -0.2], 'Bảo vệ trực');
    }
    list.push(g);
  } else if (key === 'RF') {
    const open = [25200, 82800];
    // Tỉ lệ bàn có khách theo giờ (phút trong ngày → tỉ lệ)
    const frac = (minute: number) => {
      let v = 0.2;
      for (const [t, f] of [
        [420, 0.2],
        [540, 0.12],
        [660, 0.35],
        [690, 0.75],
        [810, 0.4],
        [1020, 0.55],
        [1110, 0.85],
        [1260, 0.6],
      ])
        if (minute >= t) v = f;
      return v;
    };
    scene.seats.forEach((s, si) => {
      let a: number | null = null;
      for (let t = open[0]; t <= open[1]; t += 1800) {
        const on = t < open[1] && hash(`${date}rf${si}|${t}`) < frac(t / 60);
        if (on && a === null) a = t + (t === open[0] ? 0 : hash(`${date}${si}${t}`) * 600);
        if (!on && a !== null) {
          list.push(
            worker(s, `rf${si}${a}`, a, t - hash(`${date}${si}${t}l`) * 400, { every: [20, 30], noLunch: true, inTag: 'Lên rooftop', outTag: 'Ra về' }),
          );
          a = null;
        }
      }
    });
    const bt = timeline('bartender', 'bar');
    bt.at(open[0], [2.3, 11.9]).walk([6.25, 7.4], 'Vào ca');
    while (bt.t < open[1]) bt.stand(20, [-1, 0], 'Pha chế').walk([6.25, 9.7], 'Pha chế').stand(20, [-1, 0], 'Pha chế').walk([6.25, 7.4], 'Pha chế');
    list.push(bt);
    const wt = timeline('waiter', 'bar');
    wt.at(open[0] + 600, [4.3, 7.6]);
    const tables: WorldPoint[] = [
      [2.6, 7.6],
      [2.6, 9.8],
      [3.6, 6.0],
      [4.6, 4.3],
    ];
    let i = 0;
    while (wt.t < open[1] - 600) wt.walk(tables[i++ % 4], 'Phục vụ').stand(8, [-1, 0], 'Phục vụ').walk([4.3, 7.6], 'Phục vụ').stand(15, [1, 0], 'Chờ món');
    list.push(wt);
  }
  return list;
}

/** "HH:MM" của giây trong ngày. */
export function clockLabel(sec: number): string {
  const s = Math.max(0, Math.min(DAY_SECONDS - 1, Math.floor(sec)));
  return `${pad2(Math.floor(s / 3600))}:${pad2(Math.floor(s / 60) % 60)}`;
}

/** Giây hiện tại trong ngày theo giờ Việt Nam (UTC+7). */
export function nowSecondsVn(now = Date.now()): number {
  return (now / 1000 + 7 * 3600) % DAY_SECONDS;
}
