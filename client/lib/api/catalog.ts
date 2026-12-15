import { api } from './client';
import type { QueryParams } from './schema-helpers';
import type { Building, BuildingDetail, Floor, FloorPlanDetail, Paginated, PeriodUnit, Room, RoomAvailability, RoomDetail, RoomHours } from './types';

export type ListBuildingsQuery = QueryParams<'/buildings', 'get'>;

/** GET /buildings: khách chỉ thấy tòa đang hoạt động */
export function listBuildings(query: Partial<ListBuildingsQuery> = {}, signal?: AbortSignal): Promise<Paginated<Building>> {
  return api<Paginated<Building>>('/buildings', { query: { ...query }, signal });
}

/** GET /buildings/:id: kèm danh sách tầng và số chỗ trống từng tầng */
export function getBuilding(id: number, signal?: AbortSignal): Promise<BuildingDetail> {
  return api<BuildingDetail>(`/buildings/${id}`, { signal });
}

/** GET /buildings/:id/floors */
export function listFloors(buildingId: number, signal?: AbortSignal): Promise<Floor[]> {
  return api<Floor[]>(`/buildings/${buildingId}/floors`, { signal });
}

/** GET /floors/:floorId/rooms */
export function listRooms(floorId: number, signal?: AbortSignal): Promise<Room[]> {
  return api<Room[]>(`/floors/${floorId}/rooms`, { signal });
}

/** GET /floors/:id/plan: ảnh tầng, phòng (vùng bấm) và ghế (điểm) kèm trạng thái trống hiện tại */
export function getFloorPlan(floorId: number, signal?: AbortSignal): Promise<FloorPlanDetail> {
  return api<FloorPlanDetail>(`/floors/${floorId}/plan`, { signal });
}

/** GET /rooms/:id: kèm tầng, tòa và danh sách ghế */
export function getRoom(id: number, signal?: AbortSignal): Promise<RoomDetail> {
  return api<RoomDetail>(`/rooms/${id}`, { signal });
}

export interface PeriodQuery {
  /** YYYY-MM-DD, giờ Việt Nam */
  startDate: string;
  periodUnit: PeriodUnit;
  periodCount: number;
}

/** GET /rooms/:id/availability: chỗ trống của từng ghế và cả phòng trong kỳ thuê */
export function getRoomAvailability(roomId: number, period: PeriodQuery, signal?: AbortSignal): Promise<RoomAvailability> {
  return api<RoomAvailability>(`/rooms/${roomId}/availability`, { query: { ...period }, signal });
}

export interface HoursQuery {
  /** YYYY-MM-DD, giờ Việt Nam */
  date: string;
  seatId?: number;
}

/** GET /rooms/:id/hours: trạng thái từng khung giờ trong ngày (thuê theo giờ) */
export function getRoomHours(roomId: number, query: HoursQuery, signal?: AbortSignal): Promise<RoomHours> {
  return api<RoomHours>(`/rooms/${roomId}/hours`, { query: { ...query }, signal });
}
