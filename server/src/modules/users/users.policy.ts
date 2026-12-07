import { Policy } from '@nestjs/authorization';
import { UserRole, type User } from './user.entity.js';

@Policy()
export class UsersPolicy {
  /** Quản lý tài khoản (xem danh sách, tạo Manager, đổi vai trò, khóa / mở): chỉ Admin. */
  manage(user: User | null): boolean {
    return user?.role === UserRole.ADMIN;
  }
}
