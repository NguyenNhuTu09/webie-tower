import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Tiền cọc cho thuê dài hạn (tháng / năm): chốt trên booking lúc đặt, trả cùng tiền thuê,
 * ghi riêng trên hóa đơn; staff đánh dấu đã hoàn cọc khi hợp đồng kết thúc.
 */
export class BookingDeposit1765600000000 implements MigrationInterface {
  name = 'BookingDeposit1765600000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE bookings
        ADD COLUMN deposit_amount BIGINT UNSIGNED NOT NULL DEFAULT 0 AFTER total_amount,
        ADD COLUMN deposit_refunded_at DATETIME(3) NULL AFTER deposit_amount,
        ADD COLUMN deposit_refund_note VARCHAR(255) NULL AFTER deposit_refunded_at`);
    await queryRunner.query(`ALTER TABLE invoices ADD COLUMN deposit_amount BIGINT UNSIGNED NOT NULL DEFAULT 0 AFTER amount`);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE invoices DROP COLUMN deposit_amount`);
    await queryRunner.query(`
      ALTER TABLE bookings
        DROP COLUMN deposit_refund_note, DROP COLUMN deposit_refunded_at, DROP COLUMN deposit_amount`);
  }
}
