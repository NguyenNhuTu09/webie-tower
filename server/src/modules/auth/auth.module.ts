import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import './authentication-types.js';
import { UsersModule } from '../users/users.module.js';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { JwtAuthProvider } from './jwt-auth.provider.js';
import {
  RefreshTokenEntity,
  RevokedRefreshTokenFamilyEntity,
} from './refresh-token.entity.js';
import { TypeOrmRefreshTokenStore } from './typeorm-refresh-token.store.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([RefreshTokenEntity, RevokedRefreshTokenFamilyEntity]),
    UsersModule,
  ],
  controllers: [AuthController],
  providers: [AuthService, JwtAuthProvider, TypeOrmRefreshTokenStore],
})
export class AuthModule {}
