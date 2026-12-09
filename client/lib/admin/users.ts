import { z } from 'zod';
import { emailField, fullNameField, passwordField, phoneField } from '@/lib/auth/schemas';
import type { User, UserRole } from '@/lib/api';

/** Khớp createUserSchema của backend. Mặc định tạo tài khoản Manager. */
export const createUserFormSchema = z.object({
  fullName: fullNameField,
  email: emailField,
  phone: phoneField,
  password: passwordField,
  role: z.enum(['ADMIN', 'MANAGER', 'USER']),
});
export type CreateUserForm = z.infer<typeof createUserFormSchema>;

/** Sửa hồ sơ người khác (Admin): họ tên, số điện thoại (để trống = xóa số). */
export const userProfileFormSchema = z.object({
  fullName: fullNameField,
  phone: phoneField,
});
export type UserProfileForm = z.infer<typeof userProfileFormSchema>;

/** Body PATCH /users/:id chỉ gồm những trường đã đổi; null nếu không có gì đổi. */
export function profileChanges(
  user: Pick<User, 'fullName' | 'phone'>,
  form: UserProfileForm,
): { fullName?: string; phone?: string | null } | null {
  const changes: { fullName?: string; phone?: string | null } = {};
  if (form.fullName !== user.fullName) changes.fullName = form.fullName;
  const phone = form.phone === '' ? null : form.phone;
  if (phone !== (user.phone ?? null)) changes.phone = phone;
  return Object.keys(changes).length ? changes : null;
}

/** Backend chặn Admin tự hạ vai trò hoặc tự khóa chính mình; ẩn luôn trên giao diện. */
export function canChangeAccess(actor: Pick<User, 'id'>, target: Pick<User, 'id'>): boolean {
  return actor.id !== target.id;
}

export const ROLE_HINTS: Record<UserRole, string> = {
  ADMIN: 'Toàn quyền: mọi tòa nhà, người dùng và doanh thu.',
  MANAGER: 'Quản lý tòa được Admin gán: phòng, giá, booking, khách thuê.',
  USER: 'Khách thuê: tự đặt chỗ, thanh toán, gia hạn.',
};
