import {
  BadRequestException,
  HttpStatus,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { PasswordHasher, TokenService } from '@nestjs/authentication';
import { Repository } from 'typeorm';
import { AppException } from '../../common/app-exception.js';
import { isUniqueViolation } from '../../common/db-errors.js';
import { paginate, type Paginated } from '../../common/pagination.js';
import { User, UserRole, UserStatus } from './user.entity.js';
import { toUserResponse, type UserResponse } from './user.mapper.js';
import type {
  CreateUser,
  ListUsersQuery,
  UpdateProfile,
  UpdateUser,
} from './users.schemas.js';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User) private readonly users: Repository<User>,
    private readonly passwordHasher: PasswordHasher,
    private readonly tokens: TokenService,
  ) {}

  /** Dùng cho xác thực ở mỗi request: tài khoản bị khóa coi như không tồn tại. */
  findActiveById(id: number): Promise<User | null> {
    return this.users.findOneBy({ id, status: UserStatus.ACTIVE });
  }

  async getById(id: number): Promise<UserResponse> {
    const user = await this.users.findOneBy({ id });
    if (!user) throw new NotFoundException('Không tìm thấy người dùng');
    return toUserResponse(user);
  }

  /**
   * Kiểm tra email + mật khẩu. Luôn chạy so khớp hash (kể cả khi email không tồn tại)
   * để thời gian phản hồi không tiết lộ email nào đã đăng ký.
   */
  async verifyCredentials(email: string, password: string): Promise<User | null> {
    const found = await this.users
      .createQueryBuilder('user')
      .addSelect('user.passwordHash')
      .where('user.email = :email', { email })
      .getOne();
    const valid = await this.passwordHasher.verify(password, found?.passwordHash);
    if (!valid || !found) return null;

    if (this.passwordHasher.needsRehash(found.passwordHash)) {
      await this.users.update(found.id, {
        passwordHash: await this.passwordHasher.hash(password),
        updatedAt: new Date(),
      });
    }
    const { passwordHash: _hash, ...user } = found;
    return Object.assign(new User(), user);
  }

  async create(input: CreateUser): Promise<UserResponse> {
    const user = this.users.create({
      email: input.email,
      passwordHash: await this.passwordHasher.hash(input.password),
      fullName: input.fullName,
      phone: input.phone ?? null,
      role: input.role,
      status: UserStatus.ACTIVE,
    });
    try {
      return toUserResponse(await this.users.save(user));
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new AppException(HttpStatus.CONFLICT, 'EMAIL_TAKEN', 'Email đã được sử dụng');
      }
      throw error;
    }
  }

  async list(query: ListUsersQuery): Promise<Paginated<UserResponse>> {
    const qb = this.users.createQueryBuilder('user');
    if (query.role) qb.andWhere('user.role = :role', { role: query.role });
    if (query.status) qb.andWhere('user.status = :status', { status: query.status });
    if (query.q) {
      qb.andWhere('(user.email LIKE :q OR user.fullName LIKE :q)', {
        q: `%${escapeLike(query.q)}%`,
      });
    }
    const [items, total] = await qb
      .orderBy('user.id', 'DESC')
      .skip((query.page - 1) * query.limit)
      .take(query.limit)
      .getManyAndCount();
    return paginate(items.map(toUserResponse), total, query);
  }

  /** Admin sửa tài khoản. Admin không tự hạ vai trò hay tự khóa chính mình. */
  async updateByAdmin(actor: User, id: number, changes: UpdateUser): Promise<UserResponse> {
    if (
      actor.id === id &&
      ((changes.role && changes.role !== UserRole.ADMIN) ||
        changes.status === UserStatus.LOCKED)
    ) {
      throw new AppException(
        HttpStatus.BAD_REQUEST,
        'CANNOT_DEMOTE_OR_LOCK_SELF',
        'Không thể tự đổi vai trò hoặc tự khóa tài khoản của chính mình',
      );
    }
    const result = await this.users.update(id, { ...changes, updatedAt: new Date() });
    if (!result.affected) throw new NotFoundException('Không tìm thấy người dùng');

    // Khóa tài khoản: thu hồi mọi refresh token. Access token còn lại sẽ bị từ chối
    // ngay ở request kế tiếp, vì xác thực đọc lại trạng thái tài khoản mỗi lần.
    if (changes.status === UserStatus.LOCKED) {
      await this.tokens.revokeAll(String(id));
    }
    return this.getById(id);
  }

  async updateProfile(userId: number, changes: UpdateProfile): Promise<UserResponse> {
    await this.users.update(userId, { ...changes, updatedAt: new Date() });
    return this.getById(userId);
  }

  /** Đổi mật khẩu rồi đăng xuất mọi thiết bị khác (thu hồi toàn bộ refresh token). */
  async changePassword(userId: number, currentPassword: string, newPassword: string): Promise<void> {
    const found = await this.users
      .createQueryBuilder('user')
      .addSelect('user.passwordHash')
      .where('user.id = :userId', { userId })
      .getOne();
    if (!found) throw new NotFoundException('Không tìm thấy người dùng');
    if (!(await this.passwordHasher.verify(currentPassword, found.passwordHash))) {
      throw new AppException(HttpStatus.BAD_REQUEST, 'WRONG_PASSWORD', 'Mật khẩu hiện tại không đúng');
    }
    if (currentPassword === newPassword) {
      throw new BadRequestException('Mật khẩu mới phải khác mật khẩu hiện tại');
    }
    await this.users.update(userId, {
      passwordHash: await this.passwordHasher.hash(newPassword),
      updatedAt: new Date(),
    });
    await this.tokens.revokeAll(String(userId));
  }
}

function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, (char) => `\\${char}`);
}
