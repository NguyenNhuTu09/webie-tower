import { z } from 'zod';

/** Khớp quy tắc của backend (server/src/modules/users/users.schemas.ts) để báo lỗi ngay trên form. */
export const emailField = z.string().trim().min(1, 'Nhập email').max(255).pipe(z.email('Email không hợp lệ'));
export const passwordField = z.string().min(8, 'Mật khẩu tối thiểu 8 ký tự').max(128, 'Mật khẩu tối đa 128 ký tự');
export const fullNameField = z.string().trim().min(1, 'Nhập họ tên').max(120, 'Họ tên tối đa 120 ký tự');
/** Để trống = không có số điện thoại */
export const phoneField = z
  .string()
  .trim()
  .refine((value) => value === '' || /^(\+84|0)\d{9,10}$/.test(value), 'Số điện thoại không hợp lệ');

export const loginFormSchema = z.object({
  email: emailField,
  password: z.string().min(1, 'Nhập mật khẩu'),
});
export type LoginForm = z.infer<typeof loginFormSchema>;

export const registerFormSchema = z
  .object({
    fullName: fullNameField,
    email: emailField,
    phone: phoneField,
    password: passwordField,
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Mật khẩu nhập lại không khớp',
  });
export type RegisterForm = z.infer<typeof registerFormSchema>;

export const profileFormSchema = z.object({
  fullName: fullNameField,
  phone: phoneField,
});
export type ProfileForm = z.infer<typeof profileFormSchema>;

export const passwordFormSchema = z
  .object({
    currentPassword: z.string().min(1, 'Nhập mật khẩu hiện tại'),
    newPassword: passwordField,
    confirmPassword: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Mật khẩu nhập lại không khớp',
  })
  .refine((data) => data.newPassword !== data.currentPassword, {
    path: ['newPassword'],
    message: 'Mật khẩu mới phải khác mật khẩu hiện tại',
  });
export type PasswordForm = z.infer<typeof passwordFormSchema>;
