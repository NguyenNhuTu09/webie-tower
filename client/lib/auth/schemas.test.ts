import { describe, expect, it } from 'vitest';
import { passwordFormSchema, registerFormSchema } from './schemas';

describe('auth form schemas', () => {
  const base = { fullName: 'An', email: 'an@example.com', phone: '', password: '12345678', confirmPassword: '12345678' };

  it('đăng ký hợp lệ, số điện thoại để trống được', () => {
    expect(registerFormSchema.safeParse(base).success).toBe(true);
  });

  it('báo lỗi số điện thoại sai và mật khẩu nhập lại không khớp', () => {
    const result = registerFormSchema.safeParse({ ...base, phone: '123', confirmPassword: 'x' });
    expect(result.success).toBe(false);
    const paths = result.error!.issues.map((issue) => issue.path.join('.'));
    expect(paths).toEqual(expect.arrayContaining(['phone', 'confirmPassword']));
  });

  it('số điện thoại +84 hợp lệ', () => {
    expect(registerFormSchema.safeParse({ ...base, phone: '+84912345678' }).success).toBe(true);
  });

  it('mật khẩu mới phải khác mật khẩu cũ', () => {
    const result = passwordFormSchema.safeParse({ currentPassword: '12345678', newPassword: '12345678', confirmPassword: '12345678' });
    expect(result.success).toBe(false);
  });
});
