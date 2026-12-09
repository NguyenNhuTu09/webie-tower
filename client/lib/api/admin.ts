import { api } from './client';
import type { QueryParams, RequestBody } from './schema-helpers';
import type { BuildingDetail, Floor, Paginated, User } from './types';

export type CreateBuildingBody = RequestBody<'/buildings', 'post'>;
export type UpdateBuildingBody = RequestBody<'/buildings/{id}', 'patch'>;
export type CreateFloorBody = RequestBody<'/buildings/{buildingId}/floors', 'post'>;
export type UpdateFloorBody = RequestBody<'/floors/{id}', 'patch'>;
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
