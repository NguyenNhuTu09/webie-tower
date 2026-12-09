import { api } from './client';
import type { QueryParams, RequestBody } from './schema-helpers';
import type { BuildingDetail, Floor, Paginated, RoomDetail, Seat, User } from './types';

export type CreateBuildingBody = RequestBody<'/buildings', 'post'>;
export type UpdateBuildingBody = RequestBody<'/buildings/{id}', 'patch'>;
export type CreateFloorBody = RequestBody<'/buildings/{buildingId}/floors', 'post'>;
export type UpdateFloorBody = RequestBody<'/floors/{id}', 'patch'>;
export type CreateRoomBody = RequestBody<'/floors/{floorId}/rooms', 'post'>;
export type UpdateRoomBody = RequestBody<'/rooms/{id}', 'patch'>;
export type SaveLayoutBody = RequestBody<'/rooms/{id}/layout', 'put'>;
export type UpdateSeatBody = RequestBody<'/seats/{id}', 'patch'>;
export type ListUsersQuery = QueryParams<'/users', 'get'>;

/** POST /buildings (Admin) */
export function createBuilding(body: CreateBuildingBody): Promise<BuildingDetail> {
  return api<BuildingDetail>('/buildings', { method: 'POST', body });
}

/** PATCH /buildings/:id (Admin; Manager chỉ tòa của mình, không đổi trạng thái) */
export function updateBuilding(id: number, body: UpdateBuildingBody): Promise<BuildingDetail> {
  return api<BuildingDetail>(`/buildings/${id}`, { method: 'PATCH', body });
}

/** PUT /buildings/:id/manager (Admin). null để bỏ gán. */
export function assignManager(id: number, managerId: number | null): Promise<BuildingDetail> {
  return api<BuildingDetail>(`/buildings/${id}/manager`, { method: 'PUT', body: { managerId } });
}

/** DELETE /buildings/:id (Admin, chỉ tòa chưa có tầng) */
export function deleteBuilding(id: number): Promise<void> {
  return api<void>(`/buildings/${id}`, { method: 'DELETE' });
}

/** POST /buildings/:id/floors */
export function createFloor(buildingId: number, body: CreateFloorBody): Promise<Floor> {
  return api<Floor>(`/buildings/${buildingId}/floors`, { method: 'POST', body });
}

/** PATCH /floors/:id */
export function updateFloor(id: number, body: UpdateFloorBody): Promise<Floor> {
  return api<Floor>(`/floors/${id}`, { method: 'PATCH', body });
}

/** DELETE /floors/:id (chỉ tầng chưa có phòng) */
export function deleteFloor(id: number): Promise<void> {
  return api<void>(`/floors/${id}`, { method: 'DELETE' });
}

/** GET /users (Admin) */
export function listUsers(query: Partial<ListUsersQuery> = {}, signal?: AbortSignal): Promise<Paginated<User>> {
  return api<Paginated<User>>('/users', { query: { ...query }, signal });
}

/** POST /floors/:floorId/rooms */
export function createRoom(floorId: number, body: CreateRoomBody): Promise<RoomDetail> {
  return api<RoomDetail>(`/floors/${floorId}/rooms`, { method: 'POST', body });
}

/** PATCH /rooms/:id: prices chỉ cần các mức muốn đổi, null = ngừng bán mức đó */
export function updateRoom(id: number, body: UpdateRoomBody): Promise<RoomDetail> {
  return api<RoomDetail>(`/rooms/${id}`, { method: 'PATCH', body });
}

/** DELETE /rooms/:id (chỉ phòng chưa từng có booking) */
export function deleteRoom(id: number): Promise<void> {
  return api<void>(`/rooms/${id}`, { method: 'DELETE' });
}

/** PUT /rooms/:id/layout: lưu toàn bộ lưới và ghế trong một lần */
export function saveLayout(id: number, body: SaveLayoutBody): Promise<RoomDetail> {
  return api<RoomDetail>(`/rooms/${id}/layout`, { method: 'PUT', body });
}

/** PATCH /seats/:id: mã, trạng thái, giá riêng của một ghế */
export function updateSeat(id: number, body: UpdateSeatBody): Promise<Seat> {
  return api<Seat>(`/seats/${id}`, { method: 'PATCH', body });
}
