import { Policy, type PolicyBefore } from '@nestjs/authorization';
import { UserRole, type User } from '../users/user.entity.js';
import type { Building } from './building.entity.js';

@Policy()
export class BuildingsPolicy implements PolicyBefore<User> {
  /** Admin làm được mọi việc với mọi tòa nhà. */
  before(user: User | null): true | undefined {
    if (user?.role === UserRole.ADMIN) return true;
  }

  /** Việc chỉ Admin làm: tạo / xóa tòa nhà, gán Manager (Admin đã được before() cho qua). */
  administer(_user: User | null): boolean {
    return false;
  }

  /** Vào được các route quản lý (Admin hoặc Manager); quyền trên từng tòa kiểm tra ở service. */
  manageAny(user: User | null): boolean {
    return user?.role === UserRole.MANAGER;
  }

  /** Manager chỉ quản lý tòa nhà được giao cho mình. */
  manage(user: User, building: Pick<Building, 'managerId'>): boolean {
    return user.role === UserRole.MANAGER && building.managerId === user.id;
  }
}

/** Ai được thấy một tòa nhà: tòa đang hoạt động thì ai cũng thấy; tòa đã ngừng chỉ Admin và Manager của nó. */
export function canViewBuilding(
  user: User | null,
  building: Pick<Building, 'status' | 'managerId'>,
): boolean {
  if (building.status === 'ACTIVE') return true;
  if (!user) return false;
  return user.role === UserRole.ADMIN || building.managerId === user.id;
}

/** Admin / Manager mới thấy thông tin người quản lý tòa nhà. */
export function isStaff(user: User | null): boolean {
  return user?.role === UserRole.ADMIN || user?.role === UserRole.MANAGER;
}
