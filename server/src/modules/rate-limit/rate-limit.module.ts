import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';

/**
 * Giới hạn tần suất gọi API. Phải import SAU AuthenticationModule trong AppModule:
 * guard toàn cục chạy theo thứ tự module, nên lúc này request.user đã có.
 * Đã đăng nhập: tính theo người dùng; chưa đăng nhập: tính theo IP.
 */
@Module({
  imports: [
    ThrottlerModule.forRoot({
      throttlers: [{ ttl: 60_000, limit: 120 }],
      getTracker: (req: { user?: { id: number } | null; ip?: string }) =>
        req.user ? `user:${req.user.id}` : `ip:${req.ip ?? 'unknown'}`,
    }),
  ],
  providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class RateLimitModule {}
