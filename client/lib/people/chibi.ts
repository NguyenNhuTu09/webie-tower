import type { PersonState, Role } from './timeline';
import { hash, IMAGE_H, IMAGE_W, type Camera } from './scene';

/** Vẽ người kiểu chibi (đầu to) như bản demo slot_web_v2, có che khuất theo ảnh độ sâu của tầng. */

const SHIRT = ['#f4f1ea', '#3d5a80', '#e07a5f', '#81b29a', '#f2cc8f', '#6d597a', '#ee6c4d', '#98c1d9', '#c9ada7', '#5e548e', '#e5989b', '#52796f'];
const PANTS = ['#2b2d42', '#3d405b', '#5c4d3c', '#1d3557', '#6b705c'];
const SKIN = ['#f8d5b8', '#f1c39a', '#d9a066', '#a8734a'];
const HAIR = ['#2b1d14', '#4a3222', '#151515', '#8a5a35', '#c08552', '#3a2e39'];

/** Đồng phục theo vai: lễ tân, bảo vệ, nhân viên quầy bar; tag = màu chấm trên nhãn. */
const ROLE: Partial<Record<NonNullable<Role>, { shirt?: string; pants?: string; cap?: string; apron?: string; tag: string }>> = {
  staff: { shirt: '#1e3554', pants: '#16202e', tag: '#d8b779' },
  guard: { shirt: '#4a5a3a', pants: '#2a3324', cap: '#26331d', tag: '#81b29a' },
  bar: { shirt: '#1b1b1b', pants: '#1b1b1b', apron: '#9c6b43', tag: '#e07a5f' },
  held: { tag: '#f5a623' },
};
const ROLE_LABEL: Partial<Record<NonNullable<Role>, string>> = { staff: 'Lễ tân', guard: 'Bảo vệ', bar: 'Bartender' };

export type Look = { shirt: string; pants: string; skin: string; hair: string; hairStyle: number; cap?: string; apron?: string; tag: string; label?: string };

export function lookOf(id: string, role: Role = null): Look {
  const r = (role && ROLE[role]) || null;
  const h = (s: string) => hash(id + s);
  return {
    shirt: r?.shirt ?? SHIRT[Math.floor(h('s') * SHIRT.length)],
    pants: r?.pants ?? PANTS[Math.floor(h('p') * PANTS.length)],
    skin: SKIN[Math.floor(h('k') * SKIN.length)],
    hair: HAIR[Math.floor(h('h') * HAIR.length)],
    hairStyle: Math.floor(h('y') * 4),
    cap: r?.cap,
    apron: r?.apron,
    tag: r?.tag ?? '#2ec4a0',
    label: role ? ROLE_LABEL[role] : undefined,
  };
}

function rr(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fill();
}

/**
 * Vẽ một người, gốc (ox, oy) = điểm chân. m = số pixel cho 1 m; face = quay mặt về phía camera;
 * side = -1 / 0 / 1 hướng ngang trên màn hình; phase = pha bước chân. Trả về toạ độ y của đỉnh đầu.
 */
function drawChibi(c: CanvasRenderingContext2D, ox: number, oy: number, m: number, lk: Look, pose: PersonState['pose'], face: boolean, side: number, phase: number) {
  const u = m * 0.92;
  const sw = pose === 'walk' ? Math.sin(phase) : 0;
  c.fillStyle = 'rgba(0,0,0,.18)';
  c.beginPath();
  c.ellipse(ox, oy, 0.26 * u, 0.09 * u, 0, 0, 7);
  c.fill();
  const hipY = oy - 0.5 * u;
  let headY: number;
  if (pose === 'sit') {
    headY = hipY - 0.66 * u;
    c.fillStyle = lk.pants;
    rr(c, ox - 0.17 * u + side * 0.05 * u, hipY - 0.06 * u, 0.34 * u + Math.abs(side) * 0.12 * u, 0.16 * u, 0.07 * u);
    rr(c, ox + side * 0.22 * u - 0.07 * u, hipY, 0.14 * u, 0.44 * u, 0.06 * u);
  } else {
    headY = hipY - 0.7 * u;
    c.fillStyle = lk.pants;
    rr(c, ox - 0.13 * u + sw * 0.07 * u, hipY - 0.02 * u, 0.11 * u, 0.52 * u + (sw > 0 ? 0 : -sw * 0.03 * u), 0.05 * u);
    rr(c, ox + 0.02 * u - sw * 0.07 * u, hipY - 0.02 * u, 0.11 * u, 0.52 * u, 0.05 * u);
    c.fillStyle = '#2b2b2b';
    rr(c, ox - 0.15 * u + sw * 0.07 * u, oy - 0.06 * u, 0.15 * u, 0.07 * u, 0.03 * u);
    rr(c, ox - sw * 0.07 * u, oy - 0.06 * u, 0.15 * u, 0.07 * u, 0.03 * u);
  }
  // Tay
  c.fillStyle = lk.shirt;
  const arm = pose === 'walk' ? sw * 0.1 * u : 0;
  rr(c, ox - 0.27 * u, hipY - 0.48 * u + arm, 0.1 * u, 0.36 * u, 0.05 * u);
  rr(c, ox + 0.17 * u, hipY - 0.48 * u - arm, 0.1 * u, 0.36 * u, 0.05 * u);
  c.fillStyle = lk.skin;
  c.beginPath();
  c.arc(ox - 0.22 * u, hipY - 0.1 * u + arm, 0.05 * u, 0, 7);
  c.arc(ox + 0.22 * u, hipY - 0.1 * u - arm, 0.05 * u, 0, 7);
  c.fill();
  // Thân
  c.fillStyle = lk.shirt;
  rr(c, ox - 0.2 * u, hipY - 0.52 * u, 0.4 * u, 0.56 * u, 0.14 * u);
  c.fillStyle = 'rgba(255,255,255,.14)';
  rr(c, ox - 0.17 * u, hipY - 0.5 * u, 0.12 * u, 0.46 * u, 0.06 * u);
  if (lk.apron) {
    c.fillStyle = lk.apron;
    rr(c, ox - 0.15 * u, hipY - 0.3 * u, 0.3 * u, 0.38 * u, 0.06 * u);
  }
  // Đầu to
  const R = 0.25 * u;
  const hx = ox;
  const hy = headY;
  c.fillStyle = lk.skin;
  c.beginPath();
  c.arc(hx, hy, R, 0, 7);
  c.fill();
  c.fillStyle = lk.hair;
  if (face) {
    c.beginPath();
    c.arc(hx, hy - 0.02 * u, R * 1.04, Math.PI * 1.02, Math.PI * 1.98);
    c.fill();
    if (lk.hairStyle === 1) {
      c.beginPath();
      c.arc(hx - R * 0.75, hy + R * 0.1, R * 0.32, 0, 7);
      c.arc(hx + R * 0.75, hy + R * 0.1, R * 0.32, 0, 7);
      c.fill();
    }
    if (lk.hairStyle === 2) {
      rr(c, hx - R * 1.02, hy - R * 0.2, R * 0.34, R * 1.25, R * 0.15);
      rr(c, hx + R * 0.68, hy - R * 0.2, R * 0.34, R * 1.25, R * 0.15);
    }
    if (lk.hairStyle === 3) {
      c.beginPath();
      c.arc(hx, hy - R * 1.05, R * 0.32, 0, 7);
      c.fill();
    }
    const ex = side * 0.05 * u;
    c.fillStyle = '#1c1c1c';
    c.beginPath();
    c.arc(hx - 0.08 * u + ex, hy + 0.02 * u, 0.026 * u, 0, 7);
    c.arc(hx + 0.08 * u + ex, hy + 0.02 * u, 0.026 * u, 0, 7);
    c.fill();
    c.fillStyle = 'rgba(230,120,120,.35)';
    c.beginPath();
    c.arc(hx - 0.14 * u + ex, hy + 0.08 * u, 0.035 * u, 0, 7);
    c.arc(hx + 0.14 * u + ex, hy + 0.08 * u, 0.035 * u, 0, 7);
    c.fill();
  } else {
    c.beginPath();
    c.arc(hx, hy, R * 1.03, 0, 7);
    c.fill();
    if (lk.hairStyle === 2) rr(c, hx - R * 0.9, hy, R * 1.8, R * 1.1, R * 0.4);
  }
  if (lk.cap) {
    c.fillStyle = lk.cap;
    c.beginPath();
    c.arc(hx, hy - R * 0.25, R * 1.05, Math.PI, 0);
    c.fill();
    rr(c, hx - R * 1.25 * (side < 0 ? 1 : 0.1), hy - R * 0.32, R * 1.35, R * 0.18, R * 0.08);
  }
  return headY - R;
}

export type Sprite = { canvas: HTMLCanvasElement; x: number; y: number; tagY: number; footX: number };

/** Ảnh độ sâu nửa độ phân giải (1000 × 625): khoảng cách tới bề mặt gần nhất ở mỗi điểm ảnh, 1e9 = trống. */
export type DepthMap = Float32Array;
export const DEPTH_W = IMAGE_W / 2;
export const DEPTH_H = IMAGE_H / 2;

export function decodeDepth(pixels: Uint8ClampedArray): DepthMap {
  const d = new Float32Array(DEPTH_W * DEPTH_H);
  for (let i = 0; i < d.length; i++) d[i] = pixels[i * 4 + 3] < 128 ? 1e9 : 20 + (pixels[i * 4] / 255 + pixels[i * 4 + 1] / 65025) * 42;
  return d;
}

/**
 * Vẽ người ra một canvas nhỏ, xoá các điểm ảnh bị bàn ghế / tường phía trước che (so với ảnh độ sâu).
 * Tư thế đứng yên / ngồi được cache theo chữ ký, chỉ người đang đi mới vẽ lại mỗi khung hình.
 */
export function makeSprite(cam: Camera, depth: DepthMap | null, id: string, lk: Look, st: PersonState, cache: Map<string, Sprite>): Sprite {
  const foot = cam.project(st.x, st.y, st.b);
  const m = cam.pxPerMeter * 1.12;
  const dsx = cam.project(st.x + st.dir[0], st.y + st.dir[1], st.b)[0] - foot[0];
  const side = Math.abs(dsx) < 8 ? 0 : Math.sign(dsx);
  const face = st.dir[0] * cam.floorDir[0] + st.dir[1] * cam.floorDir[1] < 0.25;
  const phase = st.pose === 'walk' ? (st.dist / 0.32) * Math.PI : 0;
  const sig = st.pose === 'walk' ? null : `${id}|${st.pose}|${st.x.toFixed(2)}|${st.y.toFixed(2)}|${face}|${side}|${depth ? 1 : 0}`;
  if (sig) {
    const hit = cache.get(sig);
    if (hit) return hit;
  }
  const w = Math.ceil(m * 1.1);
  const h = Math.ceil(m * 1.75);
  const ox = w / 2;
  const oy = h - m * 0.15;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const c = canvas.getContext('2d', { willReadFrequently: true })!;
  const top = drawChibi(c, ox, oy, m, lk, st.pose, face, side, phase);
  if (depth) {
    const img = c.getImageData(0, 0, w, h);
    const a = img.data;
    const x0 = Math.round(foot[0] - ox);
    const y0 = Math.round(foot[1] - oy);
    const d0 = cam.depth(st.x, st.y, st.b);
    for (let j = 0; j < h; j++) {
      const sy = y0 + j;
      if (sy < 0 || sy >= IMAGE_H) continue;
      const height = Math.max(0, (foot[1] - sy) / cam.pxPerMeter);
      const dp = d0 + height * cam.fz;
      const eps = j > oy - m * 0.05 ? 0.45 : 0.16;
      const row = (sy >> 1) * DEPTH_W;
      for (let i = 0; i < w; i++) {
        const q = (j * w + i) * 4;
        if (!a[q + 3]) continue;
        const sx = x0 + i;
        if (sx < 0 || sx >= IMAGE_W) continue;
        if (depth[row + (sx >> 1)] + eps < dp) a[q + 3] = 0;
      }
    }
    c.putImageData(img, 0, 0);
  }
  const sprite: Sprite = { canvas, x: Math.round(foot[0] - ox), y: Math.round(foot[1] - oy), tagY: foot[1] - (oy - top) - 8, footX: foot[0] };
  if (sig) {
    if (cache.size > 400) cache.clear();
    cache.set(sig, sprite);
  }
  return sprite;
}

/** Nhãn việc đang làm phía trên đầu ("→ Lấy nước", "Đang giữ chỗ"...). */
export function drawTag(c: CanvasRenderingContext2D, x: number, y: number, text: string, dot: string, fontFamily: string) {
  c.font = `600 22px ${fontFamily || 'system-ui, sans-serif'}`;
  const w = c.measureText(text).width + 34;
  c.fillStyle = 'rgba(11,20,36,.86)';
  c.beginPath();
  c.roundRect(x - w / 2, y - 34, w, 32, 16);
  c.fill();
  c.fillStyle = dot;
  c.beginPath();
  c.arc(x - w / 2 + 15, y - 18, 5, 0, 7);
  c.fill();
  c.fillStyle = '#fff';
  c.textBaseline = 'middle';
  c.fillText(text, x - w / 2 + 26, y - 17);
}
