import type { Floor, FloorPlanDetail, PeriodUnit, Prices } from './api';

/** Tóm tắt một tầng cho danh sách tầng cạnh tòa 3D và thẻ khi rê chuột. */
export interface FloorSummary {
  id: number;
  /** "RF", "07"... "B1" */
  code: string;
  floorNumber: number;
  name: string;
  description: string | null;
  isBookable: boolean;
  isRoof: boolean;
  /** Còn trống lúc này: chỗ ngồi (hot desk) hoặc phòng; null với tầng chỉ xem hoặc chưa tải xong */
  free: { count: number; total: number; noun: 'chỗ' | 'phòng' } | null;
  /** Giá thấp nhất ở đơn vị thuê nhỏ nhất của tầng */
  priceFrom: { amount: number; unit: PeriodUnit } | null;
}

const UNIT_ORDER: PeriodUnit[] = ['HOUR', 'DAY', 'WEEK', 'MONTH', 'YEAR'];
const PRICE_KEY: Record<PeriodUnit, keyof Prices> = { HOUR: 'hour', DAY: 'day', WEEK: 'week', MONTH: 'month', YEAR: 'year' };
export const UNIT_SHORT: Record<PeriodUnit, string> = { HOUR: 'giờ', DAY: 'ngày', WEEK: 'tuần', MONTH: 'tháng', YEAR: 'năm' };

/** Tầng cao nhất mà không đặt chỗ được là rooftop. */
export function roofFloorNumber(floors: Pick<Floor, 'floorNumber' | 'isBookable'>[]): number | null {
  if (floors.length === 0) return null;
  const top = floors.reduce((a, b) => (b.floorNumber > a.floorNumber ? b : a));
  return top.isBookable ? null : top.floorNumber;
}

export function floorCode(floorNumber: number, isRoof: boolean): string {
  if (isRoof) return 'RF';
  if (floorNumber < 0) return `B${-floorNumber}`;
  return String(floorNumber).padStart(2, '0');
}

/** 150000 → "150k", 1500000 → "1,5 tr", 42000000 → "42 tr" */
export function compactVnd(amount: number): string {
  if (amount >= 1_000_000) {
    const value = Math.round(amount / 100_000) / 10;
    return `${String(value).replace('.', ',')} tr`;
  }
  if (amount >= 1000) return `${Math.round(amount / 1000)}k`;
  return `${amount}đ`;
}

/** Giá thấp nhất ở đơn vị nhỏ nhất có bán, trong một danh sách bảng giá. */
export function lowestPrice(list: Prices[]): FloorSummary['priceFrom'] {
  for (const unit of UNIT_ORDER) {
    const amounts = list.map((p) => p[PRICE_KEY[unit]]).filter((v): v is number => v !== null && v > 0);
    if (amounts.length > 0) return { amount: Math.min(...amounts), unit };
  }
  return null;
}

export function summarizeFloor(floor: Floor, isRoof: boolean, plan?: FloorPlanDetail): FloorSummary {
  const base = {
    id: floor.id,
    code: floorCode(floor.floorNumber, isRoof),
    floorNumber: floor.floorNumber,
    name: floor.name,
    description: floor.description,
    isBookable: floor.isBookable,
    isRoof,
  };
  if (!floor.isBookable) return { ...base, free: null, priceFrom: null };

  if (floor.seatCount > 0) {
    const seats = plan?.seats.filter((s) => s.status === 'AVAILABLE') ?? [];
    return {
      ...base,
      free: { count: floor.availableSeatCount, total: floor.seatCount, noun: 'chỗ' },
      priceFrom: lowestPrice(seats.map((s) => s.prices)),
    };
  }
  if (!plan) return { ...base, free: null, priceFrom: null };
  // Hội trường gộp từ các phòng họp: không đếm riêng để "3/3 phòng" khớp với số phòng thật
  const rooms = plan.rooms.filter((r) => r.type !== 'HALL' && r.status === 'ACTIVE');
  return {
    ...base,
    free: rooms.length > 0 ? { count: rooms.filter((r) => r.isFreeNow).length, total: rooms.length, noun: 'phòng' } : null,
    priceFrom: lowestPrice(rooms.map((r) => r.prices)),
  };
}

export interface TowerStats {
  desks: { free: number; total: number };
  meetingRooms: { free: number; total: number };
  offices: { free: number; total: number };
}

/** Số liệu ở hero: hot desk, phòng họp (cả box họp), văn phòng còn trống lúc này. */
export function towerStats(floors: Floor[], plans: FloorPlanDetail[]): TowerStats {
  const rooms = plans.flatMap((p) => p.rooms).filter((r) => r.status === 'ACTIVE');
  const count = (types: string[]) => {
    const list = rooms.filter((r) => types.includes(r.type));
    return { free: list.filter((r) => r.isFreeNow).length, total: list.length };
  };
  return {
    desks: { free: floors.reduce((n, f) => n + f.availableSeatCount, 0), total: floors.reduce((n, f) => n + f.seatCount, 0) },
    meetingRooms: count(['MEETING', 'POD']),
    offices: count(['OFFICE']),
  };
}
