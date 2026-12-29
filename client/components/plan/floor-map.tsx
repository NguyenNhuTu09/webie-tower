/* eslint-disable @next/next/no-img-element -- ảnh sơ đồ có thể là file tĩnh /webie-tower/..., không đi qua loader Cloudinary của next/image */
'use client';

import type { FloorPlan, PlanImage, Room, Seat } from '@/lib/api';
import { cn } from '@/lib/cn';
import { centroid, planImageUrl, svgPoints } from '@/lib/plan';
import type { SlotState } from '@/lib/status';
import { FloorPeople, peopleScene, type RoomSpot, type SeatSpot } from './floor-people';
import { SeatOccupants, type OccupantSpot } from './seat-occupants';
import type { PeopleClock } from '@/lib/people/clock';
import { sceneKey as sceneKeyOf } from '@/lib/people/scene';

/** Một khoảng có người trong phòng: held = đang giữ chỗ; hours = các giờ (phòng theo giờ), null = cả ngày. */
export type RoomPeople = { held: boolean; hours: number[] | null };

/**
 * Trạng thái một chỗ trên sơ đồ: như ô ghế (Trống / Giữ chỗ / Đã đặt / Không khả dụng),
 * thêm VIEW cho phòng bấm vào để xem thông tin nhưng không đặt được trong kỳ đang chọn (vd. chỉ bán theo giờ),
 * và AREA cho vùng chỉ để khoanh khu (phòng hot desk: đặt từng ghế bên trong).
 */
export type MapState = SlotState | 'VIEW' | 'AREA';

const ROOM_TONE: Record<MapState, string> = {
  AVAILABLE: 'fill-teal/25 stroke-teal hover:fill-teal/40 cursor-pointer',
  HELD: 'fill-amber/30 stroke-amber',
  BOOKED: 'fill-slate-400/35 stroke-slate-300/80',
  UNAVAILABLE: 'fill-white/5 stroke-white/30',
  VIEW: 'fill-white/10 stroke-white/50 hover:fill-white/20 cursor-pointer',
  AREA: 'fill-transparent stroke-white/25',
};

const SEAT_TONE: Record<MapState, string> = {
  AVAILABLE: 'fill-teal/35 stroke-teal hover:fill-teal/70 cursor-pointer',
  HELD: 'fill-amber stroke-amber-100',
  BOOKED: 'fill-slate-400/80 stroke-slate-200',
  UNAVAILABLE: 'fill-slate-700/80 stroke-slate-500',
  VIEW: 'fill-white/40 stroke-white/60',
  AREA: 'fill-white/40 stroke-white/60',
};

/**
 * Sơ đồ ảnh isometric của một tầng, nền tối: vùng phòng và điểm ghế tô theo trạng thái trong kỳ đang chọn.
 * Bấm phòng / ghế đặt được để chọn. Toạ độ là pixel trên ảnh gốc nên viewBox = kích thước ảnh.
 */
export function FloorMap({
  plan,
  image,
  rooms,
  seats,
  roomState,
  seatState,
  roomPeople,
  peopleDate,
  peopleClock,
  selectedRoomId,
  selectedSeatId,
  onSelectRoom,
  onSelectSeat,
  alt,
  className,
}: {
  plan: FloorPlan;
  /** Ảnh thay cho ảnh tầng (vd. bố trí hội trường); toạ độ cùng hệ với plan */
  image?: PlanImage | null;
  rooms: Room[];
  seats: Seat[];
  roomState: (room: Room) => MapState;
  seatState: (seat: Seat) => MapState;
  /** Phòng thuê nguyên phòng đang có người (đã đặt / đang giữ); mặc định theo roomState */
  roomPeople?: (room: Room) => RoomPeople[];
  /** Ngày và đồng hồ cho người chuyển động (tầng có cảnh người); không có đồng hồ thì không vẽ người chibi */
  peopleDate?: string;
  peopleClock?: PeopleClock;
  selectedRoomId: number | null;
  selectedSeatId: number | null;
  onSelectRoom: (room: Room) => void;
  onSelectSeat: (seat: Seat) => void;
  alt: string;
  className?: string;
}) {
  const shown = image ?? plan;
  const r = Math.round(plan.width / 70);
  const clickable = (state: MapState) => state === 'AVAILABLE' || state === 'VIEW';
  // Chỗ đã đặt / đang giữ có người: tầng có cảnh 3D (ảnh độ sâu + lưới vật cản) dùng người chibi đi theo đường,
  // tầng khác dùng người nhỏ đơn giản đi quanh ghế đã đặt
  const sceneKey = sceneKeyOf(shown.image);
  const scene = peopleScene(sceneKey);
  const seatSpots: SeatSpot[] = [];
  const roomSpots: RoomSpot[] = [];
  if (scene) {
    for (const seat of seats) {
      const state = seatState(seat);
      if (seat.planPoint && (state === 'BOOKED' || state === 'HELD')) seatSpots.push({ id: seat.id, point: seat.planPoint, held: state === 'HELD' });
    }
    for (const room of rooms) {
      if (!room.planKey) continue;
      const state = roomState(room);
      const entries: RoomPeople[] = roomPeople ? roomPeople(room) : state === 'BOOKED' || state === 'HELD' ? [{ held: state === 'HELD', hours: null }] : [];
      for (const entry of entries) roomSpots.push({ id: room.id, planKey: room.planKey, type: room.type, ...entry });
    }
  }
  const occupants: OccupantSpot[] = scene
    ? []
    : seats.flatMap((seat) =>
        seat.planPoint && seatState(seat) === 'BOOKED'
          ? [
              {
                id: seat.id,
                home: seat.planPoint,
                bounds: rooms.find((room) => room.id === seat.roomId)?.planShape?.points ?? null,
                peers: seats.flatMap((s) => (s.roomId === seat.roomId && s.kind === seat.kind && s.planPoint ? [s.planPoint] : [])),
              },
            ]
          : [],
      );
  const seatPoints = seats.flatMap((seat) => (seat.planPoint ? [seat.planPoint] : []));

  return (
    <div className={cn('relative isolate overflow-hidden rounded-card', className)}>
      <img src={planImageUrl(shown.image, 1600)} alt={alt} width={shown.width} height={shown.height} className="block h-auto w-full mix-blend-lighten" />
      <svg viewBox={`0 0 ${plan.width} ${plan.height}`} className="absolute inset-0 size-full">
        {rooms.map((room) => {
          if (!room.planShape) return null;
          const state = roomState(room);
          const selected = room.id === selectedRoomId;
          const canClick = clickable(state);
          return (
            <g
              key={room.id}
              role={canClick ? 'button' : undefined}
              tabIndex={canClick ? 0 : undefined}
              aria-label={canClick ? room.name : undefined}
              aria-pressed={canClick ? selected : undefined}
              className="outline-none"
              onClick={canClick ? () => onSelectRoom(room) : undefined}
              onKeyDown={canClick ? (event) => activate(event, () => onSelectRoom(room)) : undefined}
            >
              <polygon
                points={svgPoints(room.planShape.points)}
                className={cn('transition-colors', selected ? 'fill-amber/35 stroke-amber' : ROOM_TONE[state])}
                strokeWidth={selected ? 8 : 4}
                strokeDasharray={state === 'AREA' ? '14 10' : undefined}
              />
              {state !== 'AREA' && <PlanTag point={room.planShape.label ?? centroid(room.planShape.points)} title={room.name} size={r} />}
            </g>
          );
        })}
        {plan.labels.map((label, index) => (
          <PlanTag key={index} point={label.point} title={label.title} subtitle={label.subtitle} size={r * 0.9} muted />
        ))}
        {seats.map((seat) => {
          if (!seat.planPoint) return null;
          const state = seatState(seat);
          const selected = seat.id === selectedSeatId;
          const canClick = state === 'AVAILABLE';
          // Chỗ đã đặt có người ngồi lên ghế: chấm hạ xuống chân ghế để không che người.
          // Tầng có người chibi: chỗ đã đặt / đang giữ chỉ còn chấm nhỏ không số (người trên ghế đã cho thấy chỗ có người)
          const occupied = !!scene && (state === 'BOOKED' || state === 'HELD') && !selected;
          const booked = occupied || (!scene && state === 'BOOKED' && !selected);
          const cy = seat.planPoint[1] + (booked ? r * 0.75 : 0);
          const radius = selected ? r * 1.25 : occupied ? r * 0.32 : booked ? r * 0.62 : r;
          return (
            <g
              key={seat.id}
              role={canClick ? 'button' : undefined}
              tabIndex={canClick ? 0 : undefined}
              aria-label={canClick ? `Ghế ${seat.code}` : undefined}
              aria-pressed={canClick ? selected : undefined}
              className="outline-none"
              onClick={canClick ? () => onSelectSeat(seat) : undefined}
              onKeyDown={canClick ? (event) => activate(event, () => onSelectSeat(seat)) : undefined}
            >
              <circle
                cx={seat.planPoint[0]}
                cy={cy}
                r={radius}
                className={cn('transition-all', selected ? 'fill-amber stroke-white' : SEAT_TONE[state])}
                strokeWidth={selected ? 9 : booked ? 3 : 4}
              />
              {!occupied && (
                <text
                  x={seat.planPoint[0]}
                  y={cy}
                  dy="0.35em"
                  textAnchor="middle"
                  fontSize={booked ? r * 0.55 : r * 0.8}
                  fontWeight={700}
                  pointerEvents="none"
                  className={selected || state === 'HELD' ? 'fill-[#0b1120]' : 'fill-white'}
                >
                  {seat.code.split('-').pop()}
                </text>
              )}
            </g>
          );
        })}
        <SeatOccupants spots={occupants} r={r} avoid={seatPoints} />
      </svg>
      {scene && sceneKey && peopleClock && peopleDate && (
        <FloorPeople sceneKey={sceneKey} date={peopleDate} seats={seatSpots} rooms={roomSpots} clock={peopleClock} />
      )}
    </div>
  );
}

function activate(event: React.KeyboardEvent, run: () => void) {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    run();
  }
}

/** Nhãn tên trên sơ đồ (dùng chung với bản xem trước trong trang quản trị). */
export function PlanTag({
  point,
  title,
  subtitle,
  size,
  muted,
}: {
  point: [number, number];
  title: string;
  subtitle?: string | null;
  size: number;
  muted?: boolean;
}) {
  const font = size * 0.9;
  const width = Math.max(title.length, subtitle?.length ?? 0) * font * 0.56 + font * 2;
  const height = subtitle ? font * 3.2 : font * 2;
  return (
    <g pointerEvents="none">
      {/* Màu nền cố định (không dùng fill-ink: trong .theme-night fill-ink bị đổi thành màu sáng, chữ trắng trên nền xám rất khó đọc). */}
      <rect
        x={point[0] - width / 2}
        y={point[1] - height / 2}
        width={width}
        height={height}
        rx={font * 0.6}
        strokeWidth={font * 0.12}
        className={muted ? 'fill-[#0b1120]/80 stroke-white/20' : 'fill-[#0b1120]/90 stroke-white/30'}
      />
      <text x={point[0]} y={point[1] - (subtitle ? font * 0.45 : 0)} dy="0.35em" textAnchor="middle" fontSize={font} fontWeight={600} className="fill-white">
        {title}
      </text>
      {subtitle && (
        <text x={point[0]} y={point[1] + font * 0.85} dy="0.35em" textAnchor="middle" fontSize={font * 0.8} className="fill-white/70">
          {subtitle}
        </text>
      )}
    </g>
  );
}
