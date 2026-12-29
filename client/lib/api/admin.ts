import { api } from './client';
import type { QueryParams, RequestBody } from './schema-helpers';
import type { Booking, BuildingDetail, Floor, FloorPlanImportResult, Paginated, Payment, RoomDetail, Seat, StaffInvoiceList, Tenant, User, UserDetail } from './types';

export type CreateBuildingBody = RequestBody<'/buildings', 'post'>;
export type UpdateBuildingBody = RequestBody<'/buildings/{id}', 'patch'>;
export type CreateFloorBody = RequestBody<'/buildings/{buildingId}/floors', 'post'>;
export type UpdateFloorBody = RequestBody<'/floors/{id}', 'patch'>;
export type CreateRoomBody = RequestBody<'/floors/{floorId}/rooms', 'post'>;
export type UpdateRoomBody = RequestBody<'/rooms/{id}', 'patch'>;
export type SaveLayoutBody = RequestBody<'/rooms/{id}/layout', 'put'>;
export type UpdateSeatBody = RequestBody<'/seats/{id}', 'patch'>;
export type ImportFloorPlanBody = RequestBody<'/floors/{id}/plan/import', 'post'>;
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

/** POST /floors/:id/plan/import: nhập file toạ độ xuất từ Blender */
export function importFloorPlan(id: number, body: ImportFloorPlanBody): Promise<FloorPlanImportResult> {
  return api<FloorPlanImportResult>(`/floors/${id}/plan/import`, { method: 'POST', body });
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

export type StaffBookingsQuery = QueryParams<'/bookings', 'get'>;
export type StaffInvoicesQuery = QueryParams<'/invoices', 'get'>;
export type TenantsQuery = QueryParams<'/buildings/{id}/tenants', 'get'>;
export type CreateUserBody = RequestBody<'/users', 'post'>;
export type UpdateUserBody = RequestBody<'/users/{id}', 'patch'>;

/** GET /bookings: danh sách cho Admin (mọi tòa) và Manager (tòa của mình) */
export function listBookings(query: Partial<StaffBookingsQuery> = {}, signal?: AbortSignal): Promise<Paginated<Booking>> {
  return api<Paginated<Booking>>('/bookings', { query: { ...query }, signal });
}

/** GET /invoices: hóa đơn cho Admin (mọi tòa) và Manager (tòa của mình) */
export function listInvoices(query: Partial<StaffInvoicesQuery> = {}, signal?: AbortSignal): Promise<StaffInvoiceList> {
  return api<StaffInvoiceList>('/invoices', { query: { ...query }, signal });
}

/** GET /buildings/:id/tenants */
export function listTenants(buildingId: number, query: Partial<TenantsQuery> = {}, signal?: AbortSignal): Promise<Paginated<Tenant>> {
  return api<Paginated<Tenant>>(`/buildings/${buildingId}/tenants`, { query: { ...query }, signal });
}

/** POST /payments/:id/mark-refunded: ghi nhận đã hoàn tiền thủ công */
export function markRefunded(paymentId: number, note?: string): Promise<Payment> {
  return api<Payment>(`/payments/${paymentId}/mark-refunded`, { method: 'POST', body: note ? { note } : {} });
}

/** POST /bookings/:id/deposit-refund: ghi nhận đã hoàn cọc (booking đã kết thúc hoặc bị hủy) */
export function refundDeposit(bookingId: number, note?: string): Promise<Booking> {
  return api<Booking>(`/bookings/${bookingId}/deposit-refund`, { method: 'POST', body: note ? { note } : {} });
}

/** GET /users/:id (Admin) */
export function getUser(id: number, signal?: AbortSignal): Promise<UserDetail> {
  return api<UserDetail>(`/users/${id}`, { signal });
}

/** POST /users (Admin): mặc định vai trò Manager */
export function createUser(body: CreateUserBody): Promise<User> {
  return api<User>('/users', { method: 'POST', body });
}

/** PATCH /users/:id (Admin): họ tên, điện thoại, vai trò, khóa / mở khóa */
export function updateUser(id: number, body: UpdateUserBody): Promise<User> {
  return api<User>(`/users/${id}`, { method: 'PATCH', body });
}
