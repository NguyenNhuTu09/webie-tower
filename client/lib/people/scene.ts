/**
 * Cảnh 3D của một tầng cho người chuyển động trên sơ đồ, theo bản demo slot_web_v2:
 * camera ortho khớp camera Blender đã render ảnh tầng, lưới vật cản 10 ô / mét để tìm đường A*,
 * và ghế theo toạ độ thế giới (mét). Ảnh sơ đồ rộng 2000 × 1250 px.
 */
export type WorldPoint = [number, number];

/** [x, y, độ cao sàn, độ cao mặt ghế, hướng nhìn x, hướng nhìn y, đơn vị] — đơn vị "S3" (hot desk), "F04_OFFICE_01", "F05_OFFICE_01|bar"... */
export type SceneSeat = [number, number, number, number, number, number, string];

export type SceneDest = {
  name: string;
  /** null = đi tới chỗ một người khác để trao đổi */
  to: WorldPoint | null;
  /** Hướng đứng khi tới; null = khuất (vd. vào WC) một lúc rồi quay lại */
  face: WorldPoint | null;
  weight: number;
};

export type SceneData = {
  /** [tâm x, tâm y, bề ngang khung nhìn (m)] của camera ortho */
  camera: [number, number, number];
  /** Lưới vật cản mã hoá RLE hex: các đoạn xen kẽ trống / vật cản, bắt đầu bằng trống */
  grid: string;
  spawn: WorldPoint;
  dests: SceneDest[];
  seats: SceneSeat[];
};

export const IMAGE_W = 2000;
export const IMAGE_H = 1250;
export const GRID_W = 74;
export const GRID_H = 191;
/** Tốc độ đi (m/s) */
export const WALK_SPEED = 1.1;

export type Camera = {
  /** Thế giới → pixel trên ảnh */
  project: (x: number, y: number, z: number) => [number, number];
  /** Độ sâu dọc trục nhìn, cùng thang với ảnh độ sâu */
  depth: (x: number, y: number, z: number) => number;
  /** Thành phần z của hướng nhìn (độ sâu tăng theo chiều cao) */
  fz: number;
  /** Số pixel cho 1 m theo chiều đứng */
  pxPerMeter: number;
  /** Hướng nhìn chiếu xuống mặt sàn (đơn vị) */
  floorDir: WorldPoint;
};

export function makeCamera([tx, ty, scale]: SceneData['camera']): Camera {
  const raw = [-1, -0.18, 1.05];
  const n = Math.hypot(...raw);
  const d = raw.map((v) => v / n);
  const loc = [tx + d[0] * 40, ty + d[1] * 40, 0.3 + d[2] * 40];
  const f = d.map((v) => -v);
  const rn = Math.hypot(f[1], f[0]);
  const r = [f[1] / rn, -f[0] / rn, 0];
  const u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
  const k = IMAGE_W / scale;
  const project = (x: number, y: number, z: number): [number, number] => {
    const p = [x - loc[0], y - loc[1], z - loc[2]];
    return [(p[0] * r[0] + p[1] * r[1] + p[2] * r[2]) * k + IMAGE_W / 2, IMAGE_H / 2 - (p[0] * u[0] + p[1] * u[1] + p[2] * u[2]) * k];
  };
  const depth = (x: number, y: number, z: number) => (x - loc[0]) * f[0] + (y - loc[1]) * f[1] + (z - loc[2]) * f[2];
  const fh = Math.hypot(f[0], f[1]);
  return { project, depth, fz: f[2], pxPerMeter: project(0, 0, 0)[1] - project(0, 0, 1)[1], floorDir: [f[0] / fh, f[1] / fh] };
}

/** Ô đi được: không chạm vật cản trong bán kính ~2 ô (người có bề ngang). */
export function walkableGrid(rle: string): Uint8Array {
  const blocked = new Uint8Array(GRID_W * GRID_H);
  let i = 0;
  let solid = false;
  for (const part of rle.split(',')) {
    const n = parseInt(part, 16);
    if (solid) blocked.fill(1, i, i + n);
    i += n;
    solid = !solid;
  }
  const walk = new Uint8Array(GRID_W * GRID_H);
  for (let y = 0; y < GRID_H; y++)
    for (let x = 0; x < GRID_W; x++) {
      let ok = 1;
      for (let dy = -2; dy <= 2 && ok; dy++)
        for (let dx = -2; dx <= 2; dx++) {
          if (dx * dx + dy * dy > 5) continue;
          const xx = x + dx;
          const yy = y + dy;
          if (xx < 0 || yy < 0 || xx >= GRID_W || yy >= GRID_H || blocked[yy * GRID_W + xx]) {
            ok = 0;
            break;
          }
        }
      walk[y * GRID_W + x] = ok;
    }
  return walk;
}

type Cell = [number, number];
const cellOf = (p: WorldPoint): Cell => [Math.max(0, Math.min(GRID_W - 1, Math.floor(p[0] * 10))), Math.max(0, Math.min(GRID_H - 1, Math.floor(p[1] * 10)))];

function nearestFree(walk: Uint8Array, c: Cell): Cell {
  if (walk[c[1] * GRID_W + c[0]]) return c;
  for (let r = 1; r < 25; r++)
    for (let dy = -r; dy <= r; dy++)
      for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        const x = c[0] + dx;
        const y = c[1] + dy;
        if (x >= 0 && y >= 0 && x < GRID_W && y < GRID_H && walk[y * GRID_W + x]) return [x, y];
      }
  return c;
}

/** Các ô đi tới được từ ô c (loang 4 hướng). */
function reachable(walk: Uint8Array, c: Cell): Uint8Array {
  const seen = new Uint8Array(GRID_W * GRID_H);
  const start = c[1] * GRID_W + c[0];
  if (!walk[start]) return seen;
  const stack = [start];
  seen[start] = 1;
  while (stack.length) {
    const i = stack.pop()!;
    const x = i % GRID_W;
    const y = (i / GRID_W) | 0;
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const xx = x + dx;
      const yy = y + dy;
      if (xx < 0 || yy < 0 || xx >= GRID_W || yy >= GRID_H) continue;
      const j = yy * GRID_W + xx;
      if (walk[j] && !seen[j]) {
        seen[j] = 1;
        stack.push(j);
      }
    }
  }
  return seen;
}

function nearestIn(mask: Uint8Array, c: Cell): Cell | null {
  let best: Cell | null = null;
  let bestDistance = Infinity;
  for (let i = 0; i < mask.length; i++) {
    if (!mask[i]) continue;
    const x = i % GRID_W;
    const y = (i / GRID_W) | 0;
    const d = (x - c[0]) ** 2 + (y - c[1]) ** 2;
    if (d < bestDistance) {
      bestDistance = d;
      best = [x, y];
    }
  }
  return best;
}

/** Hai ô có nhìn thấy nhau (đường thẳng không qua vật cản) không. */
function lineOfSight(walk: Uint8Array, a: Cell, b: Cell): boolean {
  let [x0, y0] = a;
  const [x1, y1] = b;
  const dx = Math.abs(x1 - x0);
  const dy = -Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let e = dx + dy;
  for (;;) {
    if (!walk[y0 * GRID_W + x0]) return false;
    if (x0 === x1 && y0 === y1) return true;
    const e2 = 2 * e;
    if (e2 >= dy) {
      e += dy;
      x0 += sx;
    }
    if (e2 <= dx) {
      e += dx;
      y0 += sy;
    }
  }
}

export type Path = { points: WorldPoint[]; segments: number[]; length: number };

/** Đường đi A* (8 hướng, không cắt góc) từ a tới b, làm mượt bằng line-of-sight. */
export function findPath(walk: Uint8Array, a: WorldPoint, b: WorldPoint): Path {
  const t = nearestFree(walk, cellOf(b));
  // Ô trống gần ghế nhất có thể nằm trong một khoảng kẹt không thông ra ngoài (vd. giữa bàn và quầy):
  // khi đó bước ra ô gần nhất thông được tới đích
  let s = nearestFree(walk, cellOf(a));
  const reach = reachable(walk, t);
  if (!reach[s[1] * GRID_W + s[0]]) s = nearestIn(reach, cellOf(a)) ?? s;
  const n = GRID_W * GRID_H;
  const g = new Float32Array(n).fill(1e9);
  const from = new Int32Array(n).fill(-1);
  const closed = new Uint8Array(n);
  const heap: [number, number][] = [];
  const push = (i: number, f: number) => {
    heap.push([f, i]);
    let c = heap.length - 1;
    while (c > 0) {
      const p = (c - 1) >> 1;
      if (heap[p][0] <= heap[c][0]) break;
      [heap[p], heap[c]] = [heap[c], heap[p]];
      c = p;
    }
  };
  const pop = () => {
    const top = heap[0];
    const last = heap.pop()!;
    if (heap.length) {
      heap[0] = last;
      let c = 0;
      for (;;) {
        const l = 2 * c + 1;
        const r = l + 1;
        let m = c;
        if (l < heap.length && heap[l][0] < heap[m][0]) m = l;
        if (r < heap.length && heap[r][0] < heap[m][0]) m = r;
        if (m === c) break;
        [heap[m], heap[c]] = [heap[c], heap[m]];
        c = m;
      }
    }
    return top;
  };
  const si = s[1] * GRID_W + s[0];
  const ti = t[1] * GRID_W + t[0];
  const h = (i: number) => {
    const dx = Math.abs((i % GRID_W) - t[0]);
    const dy = Math.abs(((i / GRID_W) | 0) - t[1]);
    return Math.max(dx, dy) + 0.414 * Math.min(dx, dy);
  };
  g[si] = 0;
  push(si, h(si));
  let found = false;
  while (heap.length) {
    const [, i] = pop();
    if (closed[i]) continue;
    closed[i] = 1;
    if (i === ti) {
      found = true;
      break;
    }
    const x = i % GRID_W;
    const y = (i / GRID_W) | 0;
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const xx = x + dx;
        const yy = y + dy;
        if (xx < 0 || yy < 0 || xx >= GRID_W || yy >= GRID_H) continue;
        const j = yy * GRID_W + xx;
        if (!walk[j] || closed[j]) continue;
        if (dx && dy && (!walk[y * GRID_W + xx] || !walk[yy * GRID_W + x])) continue;
        const ng = g[i] + (dx && dy ? 1.414 : 1);
        if (ng < g[j]) {
          g[j] = ng;
          from[j] = i;
          push(j, ng + h(j));
        }
      }
  }
  const cells: Cell[] = [];
  if (found) for (let i = ti; i !== -1; i = from[i]) cells.unshift([i % GRID_W, (i / GRID_W) | 0]);
  const smooth: Cell[] = [];
  if (cells.length) {
    let anchor = 0;
    smooth.push(cells[0]);
    for (let i = 2; i < cells.length; i++)
      if (!lineOfSight(walk, cells[anchor], cells[i])) {
        smooth.push(cells[i - 1]);
        anchor = i - 1;
      }
    smooth.push(cells[cells.length - 1]);
  }
  const points: WorldPoint[] = [a, ...smooth.map(([x, y]): WorldPoint => [(x + 0.5) / 10, (y + 0.5) / 10]), b];
  const segments: number[] = [];
  let length = 0;
  for (let i = 0; i < points.length - 1; i++) {
    const l = Math.hypot(points[i + 1][0] - points[i][0], points[i + 1][1] - points[i][1]);
    segments.push(l);
    length += l;
  }
  return { points, segments, length };
}

/** Vị trí và hướng sau khi đi được quãng `distance` trên đường. */
export function alongPath(path: Path, distance: number): { x: number; y: number; dir: WorldPoint } {
  let s = Math.max(0, Math.min(path.length, distance));
  for (let i = 0; i < path.segments.length; i++) {
    const l = path.segments[i];
    if (s <= l || i === path.segments.length - 1) {
      const a = path.points[i];
      const b = path.points[i + 1];
      const q = l ? Math.min(1, s / l) : 0;
      return { x: a[0] + (b[0] - a[0]) * q, y: a[1] + (b[1] - a[1]) * q, dir: l ? [(b[0] - a[0]) / l, (b[1] - a[1]) / l] : [1, 0] };
    }
    s -= l;
  }
  const end = path.points[path.points.length - 1];
  return { x: end[0], y: end[1], dir: [1, 0] };
}

/** Hash chuỗi → [0, 1), ổn định giữa các lần tải trang. */
export function hash(s: string): number {
  let h = 2166136261;
  for (const c of s) {
    h ^= c.charCodeAt(0);
    h = Math.imul(h, 16777619);
  }
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967295;
}

/** Khoá cảnh từ đường dẫn ảnh tầng: "/webie-tower/floor_F02.webp" → "F02". */
export function sceneKey(image: string): string | null {
  return /floor_([A-Z0-9]+)\.[a-z]+$/i.exec(image)?.[1] ?? null;
}
