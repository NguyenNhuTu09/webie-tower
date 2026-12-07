import { Injectable } from '@nestjs/common';
import {
  AuthenticationRegistry,
  JwtBearerProvider,
  type JwtClaims,
} from '@nestjs/authentication';
import type { User } from '../users/user.entity.js';
import { UsersService } from '../users/users.service.js';

/**
 * Xác thực header "Authorization: Bearer <access token>".
 * Mỗi request đọc lại người dùng từ database: đổi vai trò hay khóa tài khoản có hiệu lực ngay,
 * không phải chờ token hết hạn. Vai trò không nằm trong token.
 */
@Injectable()
export class JwtAuthProvider extends JwtBearerProvider<User> {
  constructor(
    private readonly users: UsersService,
    registry: AuthenticationRegistry,
  ) {
    super();
    registry.registerProvider(this);
  }

  protected validate({ sub }: JwtClaims): Promise<User | null> | null {
    const id = Number(sub);
    if (!Number.isInteger(id) || id <= 0) return null;
    return this.users.findActiveById(id);
  }
}
