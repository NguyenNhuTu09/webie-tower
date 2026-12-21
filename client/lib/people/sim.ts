import { alongPath, findPath, WALK_SPEED, type Path, type SceneData, type SceneSeat, type WorldPoint } from './scene';

/**
 * Người trên sơ đồ, chạy theo thời gian thực (không phải lịch cả ngày như demo):
 * - work: người đã đặt chỗ / thuê phòng. Ngồi làm việc, thỉnh thoảng đứng dậy đi lấy nước, vào WC,
 *   ra cửa sổ ngắm phố hay sang chỗ người khác trao đổi, rồi quay về ngồi. Đi theo đường A* tránh bàn ghế.
 * - meeting: phòng họp / box họp đang có người đặt: ngồi họp.
 * - held: chỗ đang có người giữ (chưa thanh toán): đứng cạnh ghế, ngồi thử rồi lại đứng, có nhãn "Đang giữ chỗ".
 */
export type PersonMode = 'work' | 'meeting' | 'held';

export type PersonSpec = { id: string; seat: SceneSeat; mode: PersonMode };

export type Pose = 'sit' | 'stand' | 'walk';

export type PersonState = {
  pose: Pose;
  x: number;
  y: number;
  /** Độ cao sàn */
  b: number;
  dir: WorldPoint;
  /** Quãng đã đi trong đoạn đi hiện tại (m), cho nhịp bước chân */
  dist: number;
  tag: string | null;
};

type Act =
  | { type: 'sit'; dur: number; tag?: string }
  | { type: 'stand'; dur: number; face: WorldPoint; tag: string }
  | { type: 'hide'; dur: number }
  | { type: 'walk'; to: WorldPoint; tag: string; path?: Path };

export type Person = {
  spec: PersonSpec;
  pos: WorldPoint;
  queue: Act[];
  act: Act | null;
  /** Thời gian đã ở trong act hiện tại (giây) */
  t: number;
  state: PersonState | null;
};

export const HELD_TAG = 'Đang giữ chỗ';

type Rng = () => number;

/** Khu của ghế: các ghế hot desk ("S0", "S1"...) chung một khu, còn lại theo mã phòng. */
const unitOf = (seat: SceneSeat) => (/^S\d+$/.test(seat[6]) ? 'HOT_DESK' : seat[6]);
const between = (rng: Rng, min: number, max: number) => min + rng() * (max - min);

export class Crowd {
  readonly people: Person[];
  private readonly paths = new Map<string, Path>();

  constructor(
    private readonly scene: SceneData,
    private readonly walk: Uint8Array,
    specs: PersonSpec[],
    private readonly rng: Rng = Math.random,
  ) {
    this.people = specs.map((spec) => {
      const person: Person = { spec, pos: [spec.seat[0], spec.seat[1]], queue: [], act: null, t: 0, state: null };
      // Lần đứng dậy đầu tiên lệch nhau giữa mọi người, người giữ chỗ thì đứng ngay
      if (spec.mode === 'held') person.queue.push(...this.heldLoop(spec.seat));
      else person.queue.push({ type: 'sit', dur: between(rng, 1.5, 14) });
      this.advance(person, 0);
      return person;
    });
  }

  /** Tiến dt giây cho mọi người. */
  step(dt: number) {
    for (const person of this.people) this.advance(person, dt);
  }

  private advance(p: Person, dt: number) {
    p.t += dt;
    for (let guard = 0; guard < 8; guard++) {
      if (!p.act) {
        if (p.queue.length === 0) p.queue.push(...this.plan(p));
        p.act = p.queue.shift()!;
        if (p.act.type === 'walk') p.act.path = this.path(p.pos, p.act.to);
      }
      const act = p.act;
      const duration = act.type === 'walk' ? act.path!.length / WALK_SPEED : act.dur;
      if (p.t < duration) break;
      p.t -= duration;
      if (act.type === 'walk') p.pos = [act.to[0], act.to[1]];
      p.act = null;
    }
    p.state = this.render(p);
  }

  private render(p: Person): PersonState | null {
    const act = p.act!;
    const seat = p.spec.seat;
    const tagHeld = p.spec.mode === 'held' ? HELD_TAG : null;
    switch (act.type) {
      case 'sit':
        return { pose: 'sit', x: seat[0], y: seat[1], b: seat[2], dir: [seat[4], seat[5]], dist: 0, tag: act.tag ?? tagHeld };
      case 'stand':
        return { pose: 'stand', x: p.pos[0], y: p.pos[1], b: seat[2], dir: act.face, dist: 0, tag: act.tag };
      case 'hide':
        return null;
      case 'walk': {
        const dist = p.t * WALK_SPEED;
        const q = alongPath(act.path!, dist);
        return { pose: 'walk', x: q.x, y: q.y, b: seat[2], dir: q.dir, dist, tag: act.tag };
      }
    }
  }

  private plan(p: Person): Act[] {
    const { mode, seat } = p.spec;
    const home: WorldPoint = [seat[0], seat[1]];
    if (mode === 'held') return this.heldLoop(seat);
    if (mode === 'meeting') return [{ type: 'sit', dur: 60 }];
    const dest = this.pickDest(seat);
    const work: Act = { type: 'sit', dur: between(this.rng, 10, 26) };
    if (!dest) return [work];
    return [
      { type: 'walk', to: dest.to, tag: `→ ${dest.name}` },
      dest.face ? { type: 'stand', dur: between(this.rng, 4, 9), face: dest.face, tag: dest.name } : { type: 'hide', dur: between(this.rng, 4, 8) },
      { type: 'walk', to: home, tag: 'Quay lại chỗ' },
      work,
    ];
  }

  /** Đứng cạnh ghế nhìn vào ghế, rồi ngồi thử, rồi lại đứng lên. */
  private heldLoop(seat: SceneSeat): Act[] {
    const face: WorldPoint = [seat[4], seat[5]];
    const beside: WorldPoint = [seat[0] - face[0] * 0.55, seat[1] - face[1] * 0.55];
    return [
      { type: 'walk', to: beside, tag: HELD_TAG },
      { type: 'stand', dur: between(this.rng, 5, 8), face, tag: HELD_TAG },
      { type: 'walk', to: [seat[0], seat[1]], tag: HELD_TAG },
      { type: 'sit', dur: between(this.rng, 4, 6), tag: HELD_TAG },
    ];
  }

  private pickDest(seat: SceneSeat): { name: string; to: WorldPoint; face: WorldPoint | null } | null {
    let x = this.rng();
    for (const d of this.scene.dests) {
      x -= d.weight;
      if (x > 0) continue;
      if (d.to) return { name: d.name, to: d.to, face: d.face };
      // Trao đổi: tới đứng trước chỗ của một người khác đang làm việc cùng khu (cùng văn phòng / cùng khu hot desk)
      const others = this.people.filter((o) => o.spec.mode === 'work' && o.spec.seat !== seat && unitOf(o.spec.seat) === unitOf(seat));
      const other = others[Math.floor(this.rng() * others.length)]?.spec.seat;
      if (!other) return null;
      const below = other[1] > seat[1];
      return { name: d.name, to: [other[0] - other[4] * 0.05, other[1] + (below ? -0.62 : 0.62)], face: [0, below ? 1 : -1] };
    }
    return null;
  }

  private path(a: WorldPoint, b: WorldPoint): Path {
    const key = `${a[0].toFixed(2)},${a[1].toFixed(2)}|${b[0].toFixed(2)},${b[1].toFixed(2)}`;
    let path = this.paths.get(key);
    if (!path) {
      path = findPath(this.walk, a, b);
      this.paths.set(key, path);
    }
    return path;
  }
}
