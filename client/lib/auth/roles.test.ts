import { describe, expect, it } from 'vitest';
import { homePathFor, safeNextPath } from './roles';

describe('roles', () => {
  it('trang đầu tiên theo vai trò', () => {
    expect(homePathFor('USER')).toBe('/my/bookings');
    expect(homePathFor('MANAGER')).toBe('/admin');
    expect(homePathFor('ADMIN')).toBe('/admin');
  });

  it('chỉ nhận ?next= là đường dẫn nội bộ', () => {
    expect(safeNextPath('/my/bookings/12')).toBe('/my/bookings/12');
    expect(safeNextPath('//evil.com')).toBeNull();
    expect(safeNextPath('/\\evil.com')).toBeNull();
    expect(safeNextPath('https://evil.com')).toBeNull();
    expect(safeNextPath('/login')).toBeNull();
    expect(safeNextPath(null)).toBeNull();
  });
});
