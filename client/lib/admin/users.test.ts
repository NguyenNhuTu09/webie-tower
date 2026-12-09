import { describe, expect, it } from 'vitest';
import { canChangeAccess, createUserFormSchema, profileChanges } from './users';

describe('admin users', () => {
  it('tạo tài khoản: kiểm tra email, mật khẩu, số điện thoại như backend', () => {
    const base = { fullName: 'Lan', email: 'lan@example.com', phone: '', password: 'matkhau123', role: 'MANAGER' as const };
    expect(createUserFormSchema.safeParse(base).success).toBe(true);
    expect(createUserFormSchema.safeParse({ ...base, email: 'lan' }).success).toBe(false);
    expect(createUserFormSchema.safeParse({ ...base, password: 'ngan' }).success).toBe(false);
    expect(createUserFormSchema.safeParse({ ...base, phone: '0901234567' }).success).toBe(true);
    expect(createUserFormSchema.safeParse({ ...base, phone: '12345' }).success).toBe(false);
  });

  it('hồ sơ: chỉ gửi trường đã đổi, để trống số điện thoại là xóa', () => {
    const user = { fullName: 'Lan', phone: '0901234567' };
    expect(profileChanges(user, { fullName: 'Lan', phone: '0901234567' })).toBeNull();
    expect(profileChanges(user, { fullName: 'Lan Anh', phone: '0901234567' })).toEqual({ fullName: 'Lan Anh' });
    expect(profileChanges(user, { fullName: 'Lan', phone: '' })).toEqual({ phone: null });
    expect(profileChanges({ fullName: 'Lan', phone: null }, { fullName: 'Lan', phone: '' })).toBeNull();
  });

  it('không tự đổi vai trò hay tự khóa chính mình', () => {
    expect(canChangeAccess({ id: 1 }, { id: 1 })).toBe(false);
    expect(canChangeAccess({ id: 1 }, { id: 2 })).toBe(true);
  });
});
