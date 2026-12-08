import type { UserRole } from '@/lib/api/types';

export const STAFF_ROLES: UserRole[] = ['ADMIN', 'MANAGER'];

export function isStaff(role: UserRole): boolean {
  return STAFF_ROLES.includes(role);
}

/** Trang đầu tiên sau khi đăng nhập */
export function homePathFor(role: UserRole): string {
  return isStaff(role) ? '/admin' : '/my/bookings';
}

/**
 * Chỉ nhận đường dẫn nội bộ cho tham số ?next= (chặn chuyển hướng sang trang ngoài như //evil.com).
 * Trả null nếu không hợp lệ.
 */
export function safeNextPath(value: string | null | undefined): string | null {
  if (!value || !value.startsWith('/') || value.startsWith('//') || value.startsWith('/\\')) return null;
  if (value.startsWith('/login') || value.startsWith('/register')) return null;
  return value;
}
