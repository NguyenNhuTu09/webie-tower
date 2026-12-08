import { Module } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { TypeOrmModule, type TypeOrmModuleOptions } from '@nestjs/typeorm';
import { AuthenticationModule } from '@nestjs/authentication';
import { AuthorizationModule } from '@nestjs/authorization';
import { HttpExceptionFilter } from './common/http-exception.filter.js';
import { env, type DurationString } from './config/env.js';
import { buildDataSourceOptions } from './database/typeorm.options.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { BookingsModule } from './modules/bookings/bookings.module.js';
import { BuildingsModule } from './modules/buildings/buildings.module.js';
import { HealthModule } from './modules/health/health.module.js';
import { PaymentsModule } from './modules/payments/payments.module.js';
import { DashboardModule } from './modules/dashboard/dashboard.module.js';
import { JobsModule } from './modules/jobs/jobs.module.js';
import { RoomsModule } from './modules/rooms/rooms.module.js';
import { RateLimitModule } from './modules/rate-limit/rate-limit.module.js';
import { UsersModule } from './modules/users/users.module.js';

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      useFactory: (): TypeOrmModuleOptions => ({
        ...buildDataSourceOptions(),
        // Chạy các migration còn thiếu mỗi lần server khởi động.
        migrationsRun: true,
      }),
    }),
    // Thứ tự guard toàn cục = thứ tự import: xác thực -> phân quyền -> giới hạn tần suất.
    AuthenticationModule.forRootAsync({
      useFactory: () => ({
        accessToken: {
          key: env().JWT_ACCESS_SECRET,
          ttl: env().JWT_ACCESS_TTL as DurationString,
        },
        refreshToken: { ttl: env().JWT_REFRESH_TTL as DurationString },
      }),
    }),
    AuthorizationModule.forRoot(),
    RateLimitModule,
    HealthModule,
    UsersModule,
    AuthModule,
    BuildingsModule,
    RoomsModule,
    BookingsModule,
    PaymentsModule,
    JobsModule,
    DashboardModule,
  ],
  providers: [{ provide: APP_FILTER, useClass: HttpExceptionFilter }],
})
export class AppModule {}
