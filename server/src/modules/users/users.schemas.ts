import { z } from 'zod';
import { pageQuerySchema } from '../../common/pagination.js';
import { UserRole, UserStatus } from './user.entity.js';

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .max(255)
  .pipe(z.email('Email không hợp lệ'));

export const passwordSchema = z
  .string()
  .min(8, 'Mật khẩu tối thiểu 8 ký tự')
  .max(128, 'Mật khẩu tối đa 128 ký tự');

export const fullNameSchema = z.string().trim().min(1).max(120);

export const phoneSchema = z
  .string()
  .trim()
  .regex(/^(\+84|0)\d{9,10}$/, 'Số điện thoại không hợp lệ');

const atLeastOneField = (value: object) => Object.keys(value).length > 0;

export const listUsersQuerySchema = pageQuerySchema.extend({
  role: z.enum(UserRole).optional(),
  status: z.enum(UserStatus).optional(),
  /** Tìm theo email hoặc họ tên. */
  q: z.string().trim().min(1).max(100).optional(),
});
export type ListUsersQuery = z.infer<typeof listUsersQuerySchema>;

export const createUserSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
  fullName: fullNameSchema,
  phone: phoneSchema.optional(),
  role: z.enum(UserRole).default(UserRole.MANAGER),
});
export type CreateUser = z.infer<typeof createUserSchema>;

export const updateUserSchema = z
  .object({
    fullName: fullNameSchema,
    phone: phoneSchema.nullable(),
    role: z.enum(UserRole),
    status: z.enum(UserStatus),
  })
  .partial()
  .refine(atLeastOneField, 'Không có gì để cập nhật');
export type UpdateUser = z.infer<typeof updateUserSchema>;

export const updateProfileSchema = z
  .object({
    fullName: fullNameSchema,
    phone: phoneSchema.nullable(),
  })
  .partial()
  .refine(atLeastOneField, 'Không có gì để cập nhật');
export type UpdateProfile = z.infer<typeof updateProfileSchema>;
