import { Body, Controller, Get, HttpCode, Patch, Post } from '@nestjs/common';
import { CurrentUser, Public } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { Throttle } from '@nestjs/throttler';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiConflictResponse,
  ApiForbiddenResponse,
  ApiNoContentResponse,
  ApiOperation,
  ApiTags,
  ApiTooManyRequestsResponse,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import type { User } from '../users/user.entity.js';
import { toUserResponse } from '../users/user.mapper.js';
import { updateProfileSchema, type UpdateProfile } from '../users/users.schemas.js';
import { UsersService } from '../users/users.service.js';
import {
  changePasswordSchema,
  loginSchema,
  refreshTokenSchema,
  registerSchema,
  type ChangePassword,
  type Login,
  type RefreshTokenBody,
  type Register,
} from './auth.schemas.js';
import { AuthService } from './auth.service.js';

/** Đăng nhập / đăng ký: tối đa 10 lần mỗi phút cho mỗi IP. */
const AUTH_THROTTLE = { default: { limit: 10, ttl: 60_000 } };

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly users: UsersService,
  ) {}

  @Public()
  @Throttle(AUTH_THROTTLE)
  @Post('register')
  @ApiOperation({ summary: 'Đăng ký tài khoản (vai trò User) và đăng nhập luôn' })
  @ApiConflictResponse({ description: 'EMAIL_TAKEN: email đã được sử dụng' })
  @ApiTooManyRequestsResponse({ description: 'Gọi quá nhiều lần, thử lại sau' })
  register(@Body({ schema: registerSchema }) body: Register) {
    return this.auth.register(body);
  }

  @Public()
  @Throttle(AUTH_THROTTLE)
  @Post('login')
  @HttpCode(200)
  @ApiOperation({ summary: 'Đăng nhập, nhận access token (15 phút) và refresh token' })
  @ApiUnauthorizedResponse({ description: 'INVALID_CREDENTIALS: sai email hoặc mật khẩu' })
  @ApiForbiddenResponse({ description: 'ACCOUNT_LOCKED: tài khoản đã bị khóa' })
  @ApiTooManyRequestsResponse({ description: 'Gọi quá nhiều lần, thử lại sau' })
  login(@Body({ schema: loginSchema }) body: Login) {
    return this.auth.login(body);
  }

  @Public()
  @Throttle(AUTH_THROTTLE)
  @Post('refresh')
  @HttpCode(200)
  @ApiOperation({ summary: 'Đổi refresh token lấy cặp token mới (mỗi refresh token chỉ dùng được một lần)' })
  @ApiUnauthorizedResponse({ description: 'INVALID_REFRESH_TOKEN' })
  refresh(@Body({ schema: refreshTokenSchema }) body: RefreshTokenBody) {
    return this.auth.refresh(body.refreshToken);
  }

  @ApiBearerAuth()
  @Can.Anyone()
  @Post('logout')
  @HttpCode(204)
  @ApiOperation({ summary: 'Đăng xuất: thu hồi refresh token' })
  @ApiNoContentResponse({ description: 'Đã đăng xuất' })
  async logout(@Body({ schema: refreshTokenSchema }) body: RefreshTokenBody) {
    await this.auth.logout(body.refreshToken);
  }

  @ApiBearerAuth()
  @Can.Anyone()
  @Get('me')
  @ApiOperation({ summary: 'Thông tin tài khoản đang đăng nhập' })
  me(@CurrentUser() user: User) {
    return toUserResponse(user);
  }

  @ApiBearerAuth()
  @Can.Anyone()
  @Patch('me')
  @ApiOperation({ summary: 'Sửa họ tên, số điện thoại của mình' })
  updateMe(
    @CurrentUser() user: User,
    @Body({ schema: updateProfileSchema }) body: UpdateProfile,
  ) {
    return this.users.updateProfile(user.id, body);
  }

  @ApiBearerAuth()
  @Can.Anyone()
  @Patch('me/password')
  @HttpCode(204)
  @ApiOperation({ summary: 'Đổi mật khẩu; mọi phiên đăng nhập khác bị đăng xuất' })
  @ApiBadRequestResponse({ description: 'WRONG_PASSWORD: mật khẩu hiện tại không đúng' })
  async changePassword(
    @CurrentUser() user: User,
    @Body({ schema: changePasswordSchema }) body: ChangePassword,
  ) {
    await this.users.changePassword(user.id, body.currentPassword, body.newPassword);
  }
}
