import { HttpStatus, Injectable, UnauthorizedException } from '@nestjs/common';
import { TokenService, type TokenPair } from '@nestjs/authentication';
import { AppException } from '../../common/app-exception.js';
import { UserRole, UserStatus } from '../users/user.entity.js';
import { toUserResponse, type UserResponse } from '../users/user.mapper.js';
import { UsersService } from '../users/users.service.js';
import type { Login, Register } from './auth.schemas.js';

export interface AuthResponse extends TokenPair {
  user: UserResponse;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly users: UsersService,
    private readonly tokens: TokenService,
  ) {}

  /** Tự đăng ký luôn là vai trò User; đăng ký xong được đăng nhập ngay. */
  async register(input: Register): Promise<AuthResponse> {
    const user = await this.users.create({ ...input, role: UserRole.USER });
    const tokens = await this.tokens.issue(String(user.id), { method: 'password' });
    return { user, ...tokens };
  }

  async login({ email, password }: Login): Promise<AuthResponse> {
    const user = await this.users.verifyCredentials(email, password);
    // Sai email và sai mật khẩu trả về y hệt nhau, để không lộ email nào đã đăng ký.
    if (!user) {
      throw new AppException(
        HttpStatus.UNAUTHORIZED,
        'INVALID_CREDENTIALS',
        'Email hoặc mật khẩu không đúng',
      );
    }
    // Chỉ báo "bị khóa" sau khi mật khẩu đã đúng.
    if (user.status === UserStatus.LOCKED) {
      throw new AppException(HttpStatus.FORBIDDEN, 'ACCOUNT_LOCKED', 'Tài khoản đã bị khóa');
    }
    const tokens = await this.tokens.issue(String(user.id), { method: 'password' });
    return { user: toUserResponse(user), ...tokens };
  }

  /** Đổi refresh token lấy cặp token mới. Token dùng lại sẽ thu hồi cả chuỗi (chống đánh cắp). */
  async refresh(refreshToken: string): Promise<TokenPair> {
    try {
      return await this.tokens.refresh(refreshToken);
    } catch (error) {
      if (error instanceof UnauthorizedException) throw error;
      throw new AppException(
        HttpStatus.UNAUTHORIZED,
        'INVALID_REFRESH_TOKEN',
        'Refresh token không hợp lệ, đã hết hạn hoặc đã được dùng',
      );
    }
  }

  async logout(refreshToken: string): Promise<void> {
    await this.tokens.revoke(refreshToken);
  }
}
