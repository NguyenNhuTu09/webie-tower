import {
  Injectable,
  Logger,
  type OnApplicationBootstrap,
} from '@nestjs/common';
import { SchedulerRegistry } from '@nestjs/schedule';
import { DataSource } from 'typeorm';
import { env } from '../../config/env.js';
import { HOLD_EXPIRED_REASON } from '../bookings/booking.entity.js';
import {
  NotificationsService,
  affected,
} from '../notifications/notifications.service.js';

export interface JobRunResult {
  /** HOLD / PENDING_PAYMENT quá hạn giữ chỗ đã chuyển sang CANCELLED. */
  expiredHolds: number;
  /** ACTIVE đã qua end_at, chuyển sang EXPIRED. */
  endedBookings: number;
  confirmationsSent: number;
  remindersSent: number;
  startedAt: Date;
  durationMs: number;
}

/**
 * Các việc định kỳ. Hostinger (gói Web/Cloud) không cho chạy tiến trình nền, nên mặc định
 * Cron Jobs của Hostinger gọi POST /api/internal/jobs/run mỗi phút. Trên máy local / VPS có thể
 * bật JOBS_INTERVAL_SECONDS để server tự chạy. Mỗi bước là câu UPDATE có điều kiện, chạy lặp
 * hoặc chạy chồng nhau cũng không sai dữ liệu.
 */
@Injectable()
export class JobsService implements OnApplicationBootstrap {
  private readonly logger = new Logger(JobsService.name);
  private running = false;

  constructor(
    private readonly dataSource: DataSource,
    private readonly notifications: NotificationsService,
    private readonly scheduler: SchedulerRegistry,
  ) {}

  onApplicationBootstrap(): void {
    const seconds = env().JOBS_INTERVAL_SECONDS;
    if (seconds <= 0) return;
    const timer = setInterval(() => {
      if (this.running) return;
      this.runAll().catch((error: unknown) =>
        this.logger.error(
          `Job định kỳ lỗi: ${error instanceof Error ? error.message : String(error)}`,
        ),
      );
    }, seconds * 1000);
    timer.unref();
    this.scheduler.addInterval('booking-jobs', timer);
    this.logger.log(`Job định kỳ chạy trong server mỗi ${seconds} giây`);
  }

  async runAll(now = new Date()): Promise<JobRunResult> {
    this.running = true;
    try {
      const expiredHolds = await this.expireHolds(now);
      const endedBookings = await this.expireEndedBookings(now);
      const confirmationsSent =
        await this.notifications.sendPendingConfirmations();
      const remindersSent = await this.notifications.sendDueReminders(now);
      const result = {
        expiredHolds,
        endedBookings,
        confirmationsSent,
        remindersSent,
        startedAt: now,
        durationMs: Date.now() - now.getTime(),
      };
      if (
        expiredHolds + endedBookings + confirmationsSent + remindersSent >
        0
      ) {
        this.logger.log(
          `Job: hủy ${expiredHolds} giữ chỗ quá hạn, ${endedBookings} booking hết hạn, ` +
            `${confirmationsSent} email xác nhận, ${remindersSent} email nhắc gia hạn`,
        );
      }
      return result;
    } finally {
      this.running = false;
    }
  }

  /** Nhả chỗ của booking chưa thanh toán khi hết thời gian giữ. */
  async expireHolds(now: Date): Promise<number> {
    const result = await this.dataSource.query(
      `UPDATE bookings
          SET status = 'CANCELLED', cancelled_at = ?, cancel_reason = ?, updated_at = ?
        WHERE status IN ('HOLD', 'PENDING_PAYMENT') AND hold_expires_at <= ?`,
      [now, HOLD_EXPIRED_REASON, now, now],
    );
    return affected(result);
  }

  /** Booking đã thuê xong. */
  async expireEndedBookings(now: Date): Promise<number> {
    const result = await this.dataSource.query(
      `UPDATE bookings SET status = 'EXPIRED', updated_at = ? WHERE status = 'ACTIVE' AND end_at <= ?`,
      [now, now],
    );
    return affected(result);
  }
}
