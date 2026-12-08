import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import {
  ApiBearerAuth,
  ApiConflictResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { idParamSchema } from '../../common/id-param.js';
import type { User } from './user.entity.js';
import { UsersPolicy } from './users.policy.js';
import {
  createUserSchema,
  listUsersQuerySchema,
  updateUserSchema,
  type CreateUser,
  type ListUsersQuery,
  type UpdateUser,
} from './users.schemas.js';
import { UsersService } from './users.service.js';
import { BookingsService } from '../bookings/bookings.service.js';

@ApiTags('Users')
@ApiBearerAuth()
@ApiForbiddenResponse({ description: 'Chỉ Admin được dùng các API này' })
@Can(UsersPolicy, 'manage')
@Controller('users')
export class UsersController {
  constructor(
    private readonly users: UsersService,
    private readonly bookings: BookingsService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Danh sách người dùng (lọc theo vai trò, trạng thái; tìm theo email, họ tên)' })
  list(@Query({ schema: listUsersQuerySchema }) query: ListUsersQuery) {
    return this.users.list(query);
  }

  @Post()
  @ApiOperation({ summary: 'Tạo tài khoản (mặc định vai trò Manager)' })
  @ApiConflictResponse({ description: 'EMAIL_TAKEN: email đã được sử dụng' })
  create(@Body({ schema: createUserSchema }) body: CreateUser) {
    return this.users.create(body);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Chi tiết một người dùng, kèm 20 booking gần nhất' })
  @ApiNotFoundResponse({ description: 'Không tìm thấy người dùng' })
  async get(@CurrentUser() viewer: User, @Param('id', { schema: idParamSchema }) id: number) {
    const user = await this.users.getById(id);
    const bookings = await this.bookings.listForStaff(viewer, { userId: id, page: 1, limit: 20 });
    // 20 booking gần nhất; xem thêm bằng GET /api/bookings?userId=
    return { ...user, bookingCount: bookings.total, recentBookings: bookings.items };
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Đổi họ tên, số điện thoại, vai trò; khóa hoặc mở tài khoản' })
  @ApiNotFoundResponse({ description: 'Không tìm thấy người dùng' })
  update(
    @CurrentUser() actor: User,
    @Param('id', { schema: idParamSchema }) id: number,
    @Body({ schema: updateUserSchema }) body: UpdateUser,
  ) {
    return this.users.updateByAdmin(actor, id, body);
  }
}
