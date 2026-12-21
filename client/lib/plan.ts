import type { PlanPoint, Room, RoomType, SeatKind } from './api/types';
import { cloudinaryUrl } from './media';

/** URL của ảnh sơ đồ: đường dẫn tĩnh và URL https giữ nguyên, còn lại là public_id Cloudinary. */
export function planImageUrl(ref: string, width?: number): string {
  if (ref.startsWith('/') || ref.startsWith('https://')) return ref;
  return cloudinaryUrl(ref, { width });
}

/** Chuỗi "x,y x,y ..." cho thuộc tính points của <polygon>. */
export function svgPoints(points: PlanPoint[]): string {
  return points.map(([x, y]) => `${x},${y}`).join(' ');
}

/** Trọng tâm đơn giản (trung bình các đỉnh), dùng đặt nhãn khi phòng chưa có điểm nhãn. */
export function centroid(points: PlanPoint[]): PlanPoint {
  const n = points.length || 1;
  return [points.reduce((s, p) => s + p[0], 0) / n, points.reduce((s, p) => s + p[1], 0) / n];
}

export const ROOM_TYPE_LABEL: Record<RoomType, string> = {
  HOT_DESK: 'Hot desk',
  MEETING: 'Phòng họp',
  OFFICE: 'Văn phòng',
  POD: 'Box họp',
  HALL: 'Hội trường',
};

export const SEAT_KIND_LABEL: Record<SeatKind, string> = {
  DESK: 'Bàn',
  WINDOW_BAR: 'Quầy cửa sổ',
};

/** "Một dòng một tiện ích" -> mảng, bỏ dòng trống. */
export function linesToList(text: string): string[] {
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
}

/** Thứ tự ảnh phối cảnh: đang xem hội trường gộp thì ảnh của hội trường lên đầu, còn lại ảnh hội trường xuống cuối. */
export function orderPhotos<T extends { forHall: boolean }>(photos: T[], hallFirst: boolean): T[] {
  const hall = photos.filter((p) => p.forHall);
  const rest = photos.filter((p) => !p.forHall);
  return hallFirst ? [...hall, ...rest] : [...rest, ...hall];
}

/**
 * Trang đặt chỗ của một phòng (hoặc một ghế trong phòng) = trang sơ đồ tầng với phòng / ghế đó chọn sẵn.
 * Phòng chỉ bán theo giờ mở sẵn chế độ theo giờ; hội trường gộp mở sẵn bố trí hội trường.
 */
export function roomBookingHref(
  room: Pick<Room, 'id' | 'floorId' | 'buildingId' | 'isWholeRentable' | 'prices' | 'combines'>,
  seatId?: number | null,
): string {
  const params = new URLSearchParams();
  const hourOnly =
    room.isWholeRentable && room.prices.hour !== null && [room.prices.day, room.prices.week, room.prices.month, room.prices.year].every((p) => p === null);
  if (hourOnly) params.set('unit', 'HOUR');
  if (room.combines.length > 0) params.set('layout', 'hall');
  if (seatId) params.set('seat', String(seatId));
  else params.set('room', String(room.id));
  return `/buildings/${room.buildingId}/floors/${room.floorId}?${params}`;
}
