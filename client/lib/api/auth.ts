import { api } from './client';
import type { RequestBody } from './schema-helpers';
import type { AuthResponse, User } from './types';

export type LoginBody = RequestBody<'/auth/login', 'post'>;
export type RegisterBody = RequestBody<'/auth/register', 'post'>;
export type UpdateProfileBody = RequestBody<'/auth/me', 'patch'>;
export type ChangePasswordBody = RequestBody<'/auth/me/password', 'patch'>;

/** POST /auth/login */
export function login(body: LoginBody): Promise<AuthResponse> {
  return api<AuthResponse>('/auth/login', { method: 'POST', body, auth: false });
}

/** POST /auth/register: tạo tài khoản vai trò User và đăng nhập luôn */
export function register(body: RegisterBody): Promise<AuthResponse> {
  return api<AuthResponse>('/auth/register', { method: 'POST', body, auth: false });
}

/** POST /auth/logout: thu hồi refresh token */
export function logout(refreshToken: string): Promise<void> {
  return api<void>('/auth/logout', { method: 'POST', body: { refreshToken } });
}

/** GET /auth/me */
export function getMe(signal?: AbortSignal): Promise<User> {
  return api<User>('/auth/me', { signal });
}

/** PATCH /auth/me: sửa họ tên, số điện thoại */
export function updateMe(body: UpdateProfileBody): Promise<User> {
  return api<User>('/auth/me', { method: 'PATCH', body });
}

/** PATCH /auth/me/password: đổi mật khẩu; backend thu hồi mọi phiên, kể cả phiên hiện tại */
export function changePassword(body: ChangePasswordBody): Promise<void> {
  return api<void>('/auth/me/password', { method: 'PATCH', body });
}
