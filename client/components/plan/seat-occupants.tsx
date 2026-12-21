'use client';

import { useEffect, useRef } from 'react';
import type { PlanPoint } from '@/lib/api';
import { createOccupant, seatFrame, stepOccupant, type Occupant, type WanderArea } from '@/lib/occupants';

export type OccupantSpot = {
  id: number;
  home: PlanPoint;
  bounds: PlanPoint[] | null;
  /** Vị trí các ghế cùng phòng, cùng loại: để đoán dãy ghế và phía bàn */
  peers: PlanPoint[];
};

const SHIRTS = ['#2bb3a3', '#f5a623', '#e76f51', '#6c8cff', '#e9edf5', '#c084fc', '#4ade80'];
const SKINS = ['#f1c9a5', '#e0ac85', '#c68863', '#8d5a3b'];
const HAIRS = ['#1f1a17', '#3b2a20', '#5a3a22', '#0f172a', '#7c5a3a'];

/** Chọn màu ổn định theo id để tải lại trang vẫn là "người đó". */
const pick = <T,>(list: T[], id: number, salt: number) => list[Math.abs(Math.imul(id + salt * 101, 2654435761) >>> 0) % list.length];

/**
 * Người nhỏ ở các chỗ đã đặt: ngồi, đứng dậy đi loanh quanh rồi quay về chỗ. Vẽ trong cùng SVG với sơ đồ
 * (toạ độ pixel ảnh). Mỗi khung hình chỉ đổi thuộc tính SVG qua ref, không render lại React.
 * Người dùng bật "giảm chuyển động" thì mọi người chỉ ngồi yên.
 */
export function SeatOccupants({ spots, r, avoid }: { spots: OccupantSpot[]; r: number; avoid: PlanPoint[] }) {
  const u = r * 0.85;
  const refs = useRef(new Map<number, SVGGElement>());
  const key = `${spots.map((s) => `${s.id}:${s.home.join(',')}`).join('|')}/${avoid.length}`;

  useEffect(() => {
    if (spots.length === 0) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const people = spots.map((spot) => ({
      spot,
      occupant: createOccupant(spot.home),
      area: {
        r,
        bounds: spot.bounds,
        avoid: avoid.filter((p) => p !== spot.home),
        frame: seatFrame(spot.home, spot.peers, r, spot.bounds),
      } satisfies WanderArea,
    }));
    let frame = 0;
    let last = performance.now();
    const tick = (now: number) => {
      // Tab ẩn lâu rồi quay lại: bỏ qua quãng thời gian đó thay vì cho mọi người "dịch chuyển tức thời"
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      for (const { spot, occupant, area } of people) {
        stepOccupant(occupant, dt, area);
        const node = refs.current.get(spot.id);
        if (node) drawPose(node, occupant, u);
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
    // key gom spots/avoid lại: chỉ khởi động lại khi danh sách chỗ thật sự đổi
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, r, u]);

  return (
    <g pointerEvents="none" aria-hidden="true">
      {spots.map((spot) => (
        <g
          key={spot.id}
          ref={(node) => {
            if (node) refs.current.set(spot.id, node);
            else refs.current.delete(spot.id);
          }}
          transform={`translate(${spot.home[0]} ${spot.home[1]})`}
        >
          <Figure id={spot.id} u={u} />
        </g>
      ))}
    </g>
  );
}

/** Hình người ở tư thế ngồi (pose 0); drawPose dời các phần theo tư thế và bước chân. */
function Figure({ id, u }: { id: number; u: number }) {
  const shirt = pick(SHIRTS, id, 1);
  const skin = pick(SKINS, id, 2);
  const hair = pick(HAIRS, id, 3);
  const limb = u * 0.26;
  const p = poseGeometry(0, 0, u);
  return (
    <>
      <ellipse data-part="shadow" cx={0} cy={0} rx={u * 0.55} ry={u * 0.2} fill="#000" opacity={0.15} />
      <g data-part="body">
        <line data-part="leg-back" x1={0} y1={p.hip} x2={p.footBack[0]} y2={p.footBack[1]} stroke="#1e293b" strokeWidth={limb} strokeLinecap="round" />
        <line data-part="arm-back" x1={0} y1={p.shoulder} x2={p.handBack[0]} y2={p.handBack[1]} stroke={shirt} strokeWidth={limb * 0.9} strokeLinecap="round" opacity={0.75} />
        <line data-part="torso" x1={0} y1={p.shoulder} x2={0} y2={p.hip} stroke={shirt} strokeWidth={u * 0.62} strokeLinecap="round" />
        <line data-part="leg-front" x1={0} y1={p.hip} x2={p.footFront[0]} y2={p.footFront[1]} stroke="#334155" strokeWidth={limb} strokeLinecap="round" />
        <line data-part="arm-front" x1={0} y1={p.shoulder} x2={p.handFront[0]} y2={p.handFront[1]} stroke={shirt} strokeWidth={limb * 0.9} strokeLinecap="round" />
        <circle data-part="hair" cx={-u * 0.04} cy={p.head - u * 0.05} r={u * 0.36} fill={hair} />
        <circle data-part="face" cx={u * 0.05} cy={p.head + u * 0.04} r={u * 0.3} fill={skin} />
      </g>
    </>
  );
}

/** Toạ độ các khớp theo tư thế (0 ngồi → 1 đứng) và pha bước chân; gốc toạ độ ở chân / mặt ghế, nhìn sang phải. */
function poseGeometry(pose: number, stride: number, u: number) {
  const lerp = (a: number, b: number) => a + (b - a) * pose;
  const hip = lerp(-u * 0.35, -u * 1.0);
  const shoulder = hip - u * 0.95;
  const head = shoulder - u * 0.5;
  const swing = Math.sin(stride) * u * 0.3;
  // Ngồi: chân duỗi về trước, gập xuống; đứng: chân thẳng, đánh qua lại khi đi
  const footFront: PlanPoint = [lerp(u * 0.55, swing), lerp(hip + u * 0.3, 0)];
  const footBack: PlanPoint = [lerp(u * 0.45, -swing), lerp(hip + u * 0.35, 0)];
  const handFront: PlanPoint = [lerp(u * 0.5, -swing * 0.8), lerp(shoulder + u * 0.55, shoulder + u * 0.8)];
  const handBack: PlanPoint = [lerp(u * 0.45, swing * 0.8), lerp(shoulder + u * 0.5, shoulder + u * 0.8)];
  return { hip, shoulder, head, footFront, footBack, handFront, handBack };
}

function drawPose(node: SVGGElement, o: Occupant, u: number) {
  // Nảy nhẹ theo bước chân cho dáng đi có nhịp
  const bob = o.phase === 'walk' ? -Math.abs(Math.sin(o.stride)) * u * 0.08 : 0;
  node.setAttribute('transform', `translate(${o.pos[0]} ${o.pos[1] + bob}) scale(${o.facing} 1)`);
  const p = poseGeometry(o.pose, o.stride, u);
  const parts = node.querySelectorAll<SVGElement>('[data-part]');
  for (const part of parts) {
    switch (part.dataset.part) {
      case 'shadow':
        part.setAttribute('opacity', String(0.15 + 0.2 * o.pose));
        part.setAttribute('cy', String(-bob));
        break;
      case 'torso':
        setLine(part, [0, p.shoulder], [0, p.hip]);
        break;
      case 'leg-front':
        setLine(part, [0, p.hip], p.footFront);
        break;
      case 'leg-back':
        setLine(part, [0, p.hip], p.footBack);
        break;
      case 'arm-front':
        setLine(part, [0, p.shoulder], p.handFront);
        break;
      case 'arm-back':
        setLine(part, [0, p.shoulder], p.handBack);
        break;
      case 'hair':
        part.setAttribute('cy', String(p.head - u * 0.05));
        break;
      case 'face':
        part.setAttribute('cy', String(p.head + u * 0.04));
        break;
    }
  }
}

function setLine(line: SVGElement, [x1, y1]: PlanPoint, [x2, y2]: PlanPoint) {
  line.setAttribute('x1', String(x1));
  line.setAttribute('y1', String(y1));
  line.setAttribute('x2', String(x2));
  line.setAttribute('y2', String(y2));
}
