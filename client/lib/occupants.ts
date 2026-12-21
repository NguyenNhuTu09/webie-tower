import type { PlanPoint } from './api/types';

/**
 * Người ngồi ở chỗ đã đặt trên sơ đồ tầng: ngồi một lúc, đứng dậy đi loanh quanh vài điểm gần chỗ,
 * rồi quay về ngồi xuống, lặp lại mãi. Phần này chỉ là logic thuần (không React) để test được.
 *
 * Đơn vị khoảng cách là pixel trên ảnh sơ đồ; tốc độ tính theo `r` = bán kính chấm ghế, nên ảnh to nhỏ
 * nào người cũng đi với nhịp như nhau.
 */
export type OccupantPhase = 'sit' | 'standUp' | 'walk' | 'pause' | 'sitDown';

export type Occupant = {
  home: PlanPoint;
  pos: PlanPoint;
  target: PlanPoint;
  phase: OccupantPhase;
  /** Thời gian còn lại của pha hiện tại (giây); pha walk thì không dùng */
  left: number;
  /** 0 = đang ngồi, 1 = đứng hẳn */
  pose: number;
  /** Hướng nhìn: 1 sang phải, -1 sang trái */
  facing: 1 | -1;
  /** Góc pha bước chân (radian), chỉ tăng khi đang đi */
  stride: number;
  /** Số điểm còn được ghé trước khi về chỗ */
  stops: number;
  /** Các điểm còn phải đi qua; điểm có pause = dừng lại đứng một lúc khi tới */
  route: { point: PlanPoint; pause: boolean }[];
};

export type WanderArea = {
  /** Bán kính chấm ghế trên sơ đồ, làm thước cho khoảng cách và tốc độ */
  r: number;
  /** Vùng được phép đi (thường là đa giác của phòng chứa ghế); null = chỉ giới hạn theo khoảng cách */
  bounds: PlanPoint[] | null;
  /** Các điểm không đứng lên được (ghế khác) */
  avoid: PlanPoint[];
  /** Hướng của dãy ghế và hướng lùi ra lối đi (ngược phía bàn), từ seatFrame; null = đi tự do quanh ghế */
  frame: SeatFrame | null;
};

export type SeatFrame = {
  /** Vector đơn vị dọc theo dãy ghế */
  along: PlanPoint;
  /** Vector đơn vị từ ghế lùi ra lối đi */
  out: PlanPoint;
};

/** Khoảng lùi từ ghế ra lối đi, tính theo r */
export const AISLE_R = 1.4;

export const STAND_SECONDS = 0.6;
export const SIT_SECONDS: [number, number] = [7, 18];
export const PAUSE_SECONDS: [number, number] = [1.2, 3.5];
/** Tốc độ đi, tính bằng số lần r mỗi giây */
export const WALK_SPEED_R = 1.6;
/** Nhịp bước chân (radian / giây) */
export const STRIDE_RATE = 9;

export type Rng = () => number;

const between = (rng: Rng, [min, max]: [number, number]) => min + rng() * (max - min);

export function createOccupant(home: PlanPoint, rng: Rng = Math.random): Occupant {
  return {
    home,
    pos: [home[0], home[1]],
    target: home,
    phase: 'sit',
    // Lần đứng dậy đầu tiên lệch nhau để không ai cùng đứng một lúc, và người đầu tiên đứng sớm cho thấy ngay
    left: between(rng, [1, 12]),
    pose: 0,
    facing: rng() < 0.5 ? 1 : -1,
    stride: 0,
    stops: 0,
    route: [],
  };
}

/**
 * Đoán dãy ghế và phía bàn của một ghế từ vị trí các ghế cùng loại (peers): dãy là hướng có nhiều ghế thẳng hàng nhất,
 * bàn nằm về phía dãy đối diện gần nhất (hai dãy quay mặt vào nhau qua bàn thì gần hơn hai dãy cách nhau lối đi).
 * Người đứng dậy sẽ lùi ra phía ngược lại rồi đi dọc lối đi, không đi xuyên qua bàn.
 * Chỉ truyền ghế cùng loại: quầy cửa sổ một dãy không được lấy dãy bàn bên cạnh làm "bàn" của nó.
 */
export function seatFrame(home: PlanPoint, seats: PlanPoint[], r: number, bounds: PlanPoint[] | null): SeatFrame | null {
  const others = seats.filter((p) => p !== home && (p[0] !== home[0] || p[1] !== home[1]));
  const near = others.filter((p) => Math.hypot(p[0] - home[0], p[1] - home[1]) < r * 7);
  let along: PlanPoint | null = null;
  let best = -1;
  let bestDistance = Infinity;
  for (const p of near) {
    const d = Math.hypot(p[0] - home[0], p[1] - home[1]);
    const dir: PlanPoint = [(p[0] - home[0]) / d, (p[1] - home[1]) / d];
    const inLine = others.filter((q) => Math.abs((q[0] - home[0]) * dir[1] - (q[1] - home[1]) * dir[0]) < r * 0.6).length;
    if (inLine > best || (inLine === best && d < bestDistance)) {
      best = inLine;
      bestDistance = d;
      along = dir;
    }
  }
  if (!along) return null;
  const normal: PlanPoint = [-along[1], along[0]];
  // Ghế ở dãy khác, nằm ngang hàng (không lệch xa theo dọc dãy): gần nhất là phía bàn
  let deskSide = 0;
  let deskDistance = Infinity;
  for (const q of others) {
    const dx = q[0] - home[0];
    const dy = q[1] - home[1];
    const side = dx * normal[0] + dy * normal[1];
    const offset = dx * along[0] + dy * along[1];
    if (Math.abs(side) < r * 1.2 || Math.abs(offset) > r * 2) continue;
    if (Math.abs(side) < deskDistance) {
      deskDistance = Math.abs(side);
      deskSide = Math.sign(side);
    }
  }
  let sign = -deskSide;
  if (sign === 0) {
    // Một dãy đơn (vd. quầy sát cửa sổ): lùi vào giữa phòng
    const middle = bounds && bounds.length >= 3 ? centroid(bounds) : others.length > 0 ? centroid(others) : null;
    const toward = middle ? (middle[0] - home[0]) * normal[0] + (middle[1] - home[1]) * normal[1] : normal[1];
    sign = toward >= 0 ? 1 : -1;
  }
  return { along, out: [normal[0] * sign, normal[1] * sign] };
}

function centroid(points: PlanPoint[]): PlanPoint {
  return [points.reduce((sum, p) => sum + p[0], 0) / points.length, points.reduce((sum, p) => sum + p[1], 0) / points.length];
}

/** Điểm trên lối đi ngay sau ghế. */
export function aislePoint(home: PlanPoint, area: WanderArea): PlanPoint {
  if (!area.frame) return home;
  const { out } = area.frame;
  return [home[0] + out[0] * area.r * AISLE_R, home[1] + out[1] * area.r * AISLE_R];
}

/** Điểm (x, y) có nằm trong đa giác không (ray casting). */
export function insidePolygon([x, y]: PlanPoint, polygon: PlanPoint[]): boolean {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [xi, yi] = polygon[i];
    const [xj, yj] = polygon[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/** Chọn một điểm để đi tới: cách chỗ ngồi 2–6 r, trong vùng cho phép, không đè lên ghế khác. */
export function pickTarget(home: PlanPoint, area: WanderArea, rng: Rng = Math.random): PlanPoint {
  const { r, frame } = area;
  const aisle = aislePoint(home, area);
  for (let attempt = 0; attempt < 16; attempt++) {
    let point: PlanPoint;
    if (frame) {
      // Đi dọc lối đi sau dãy ghế, lệch ra thêm chút cho tự nhiên
      const distance = r * (2 + rng() * 4) * (rng() < 0.5 ? -1 : 1);
      const drift = r * rng() * 0.5;
      point = [aisle[0] + frame.along[0] * distance + frame.out[0] * drift, aisle[1] + frame.along[1] * distance + frame.out[1] * drift];
    } else {
      const angle = rng() * Math.PI * 2;
      const distance = r * (2 + rng() * 4);
      // Sơ đồ isometric: mặt sàn bị dẹt theo chiều dọc nên đi dọc ngắn hơn đi ngang
      point = [home[0] + Math.cos(angle) * distance, home[1] + Math.sin(angle) * distance * 0.55];
    }
    if (area.bounds && area.bounds.length >= 3 && !insidePolygon(point, area.bounds)) continue;
    if (area.avoid.some((p) => Math.hypot(p[0] - point[0], p[1] - point[1]) < r * 1.3)) continue;
    return point;
  }
  // Không tìm được điểm nào hợp lệ: chỉ bước ra sau / cạnh ghế
  return frame ? aisle : [home[0] + r * 1.5, home[1] + r * 0.4];
}

/** Tiến một bước thời gian dt (giây). Trả về chính đối tượng đã cập nhật. */
export function stepOccupant(o: Occupant, dt: number, area: WanderArea, rng: Rng = Math.random): Occupant {
  switch (o.phase) {
    case 'sit':
      o.left -= dt;
      if (o.left <= 0) {
        o.phase = 'standUp';
        o.left = STAND_SECONDS;
      }
      break;
    case 'standUp':
      o.left -= dt;
      o.pose = Math.min(1, 1 - o.left / STAND_SECONDS);
      if (o.left <= 0) {
        o.pose = 1;
        o.stops = 1 + Math.floor(rng() * 3);
        o.route = [
          { point: aislePoint(o.home, area), pause: false },
          { point: pickTarget(o.home, area, rng), pause: true },
        ];
        next(o);
      }
      break;
    case 'walk': {
      const dx = o.target[0] - o.pos[0];
      const dy = o.target[1] - o.pos[1];
      const distance = Math.hypot(dx, dy);
      const step = WALK_SPEED_R * area.r * dt;
      o.stride += STRIDE_RATE * dt;
      if (distance <= step) {
        o.pos = [o.target[0], o.target[1]];
        const reached = o.route.shift();
        if (o.route.length > 0 && !reached?.pause) {
          next(o);
        } else if (o.target === o.home) {
          o.stride = 0;
          o.phase = 'sitDown';
          o.left = STAND_SECONDS;
        } else {
          o.stride = 0;
          o.phase = 'pause';
          o.left = between(rng, PAUSE_SECONDS);
        }
      } else {
        o.pos = [o.pos[0] + (dx / distance) * step, o.pos[1] + (dy / distance) * step];
      }
      break;
    }
    case 'pause':
      o.left -= dt;
      if (o.left <= 0) {
        o.stops -= 1;
        o.route =
          o.stops > 0
            ? [{ point: pickTarget(o.home, area, rng), pause: true }]
            : [
                { point: aislePoint(o.home, area), pause: false },
                { point: o.home, pause: false },
              ];
        next(o);
      }
      break;
    case 'sitDown':
      o.left -= dt;
      o.pose = Math.max(0, o.left / STAND_SECONDS);
      if (o.left <= 0) {
        o.pose = 0;
        o.phase = 'sit';
        o.left = between(rng, SIT_SECONDS);
      }
      break;
  }
  return o;
}

/** Đi tới điểm đầu tiên của route. */
function next(o: Occupant) {
  headTo(o, o.route[0].point);
}

function headTo(o: Occupant, target: PlanPoint) {
  o.phase = 'walk';
  o.target = target;
  const dx = target[0] - o.pos[0];
  if (Math.abs(dx) > 0.5) o.facing = dx > 0 ? 1 : -1;
}
