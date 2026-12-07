import { z } from 'zod';
import {
  emailSchema,
  fullNameSchema,
  passwordSchema,
  phoneSchema,
} from '../users/users.schemas.js';

export const registerSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
  fullName: fullNameSchema,
  phone: phoneSchema.optional(),
});
export type Register = z.infer<typeof registerSchema>;

export const loginSchema = z.object({
  email: emailSchema,
  // Không áp quy tắc độ dài lúc đăng nhập: mật khẩu đặt theo quy tắc cũ vẫn phải đăng nhập được.
  password: z.string().min(1).max(128),
});
export type Login = z.infer<typeof loginSchema>;

export const refreshTokenSchema = z.object({
  refreshToken: z.string().min(1).max(512),
});
export type RefreshTokenBody = z.infer<typeof refreshTokenSchema>;

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1).max(128),
  newPassword: passwordSchema,
});
export type ChangePassword = z.infer<typeof changePasswordSchema>;
