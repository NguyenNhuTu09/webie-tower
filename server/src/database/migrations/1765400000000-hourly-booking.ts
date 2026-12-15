import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Thuê theo giờ: giá một giờ cho phòng / ghế và đơn vị HOUR cho booking. */
export class HourlyBooking1765400000000 implements MigrationInterface {
  name = 'HourlyBooking1765400000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE rooms ADD COLUMN price_hour INT UNSIGNED NULL AFTER is_whole_rentable`);
    await queryRunner.query(`ALTER TABLE seats ADD COLUMN price_hour INT UNSIGNED NULL AFTER status`);
    await queryRunner.query(`
      ALTER TABLE bookings
        MODIFY period_unit ENUM('HOUR','DAY','WEEK','MONTH','YEAR') NOT NULL`);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    // Booking theo giờ không còn đơn vị để lưu: hủy chúng trước khi bỏ giá trị HOUR.
    await queryRunner.query(`DELETE FROM bookings WHERE period_unit = 'HOUR'
      AND id NOT IN (SELECT booking_id FROM payments) AND id NOT IN (SELECT booking_id FROM invoices)`);
    await queryRunner.query(`
      ALTER TABLE bookings
        MODIFY period_unit ENUM('DAY','WEEK','MONTH','YEAR') NOT NULL`);
    await queryRunner.query(`ALTER TABLE seats DROP COLUMN price_hour`);
    await queryRunner.query(`ALTER TABLE rooms DROP COLUMN price_hour`);
  }
}
