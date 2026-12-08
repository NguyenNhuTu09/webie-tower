import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Đánh dấu đã gửi email xác nhận / nhắc gia hạn, để job không gửi lặp. */
export class BookingNotifications1765200000000 implements MigrationInterface {
  name = 'BookingNotifications1765200000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE bookings
        ADD COLUMN confirmation_sent_at DATETIME(3) NULL AFTER cancel_reason,
        ADD COLUMN reminder_sent_at DATETIME(3) NULL AFTER confirmation_sent_at`);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE bookings DROP COLUMN reminder_sent_at, DROP COLUMN confirmation_sent_at`);
  }
}
