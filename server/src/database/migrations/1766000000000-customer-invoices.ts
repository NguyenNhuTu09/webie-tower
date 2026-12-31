import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Hóa đơn cho khách: có từ lúc đặt chỗ (bản nháp) thay vì chỉ khi trả tiền xong, kèm thông tin
 * xuất hóa đơn khách tự sửa. issued_at NULL = bản nháp; paid_at NULL = chưa thanh toán.
 */
export class CustomerInvoices1766000000000 implements MigrationInterface {
  name = 'CustomerInvoices1766000000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE invoices
        MODIFY COLUMN issued_at DATETIME(3) NULL,
        ADD COLUMN paid_at DATETIME(3) NULL AFTER issued_at,
        ADD COLUMN billing_name VARCHAR(120) NOT NULL DEFAULT '',
        ADD COLUMN billing_company VARCHAR(200) NULL,
        ADD COLUMN billing_tax_code VARCHAR(14) NULL,
        ADD COLUMN billing_address VARCHAR(255) NULL,
        ADD COLUMN billing_email VARCHAR(255) NOT NULL DEFAULT '',
        ADD COLUMN billing_phone VARCHAR(20) NULL,
        ADD COLUMN note VARCHAR(500) NULL`);
    // Hóa đơn cũ đều được lập lúc thanh toán thành công.
    await queryRunner.query(`
      UPDATE invoices i JOIN bookings b ON b.id = i.booking_id JOIN users u ON u.id = b.user_id
         SET i.paid_at = i.issued_at, i.billing_name = u.full_name, i.billing_email = u.email, i.billing_phone = u.phone`);
    // Chỗ đang giữ lúc nâng cấp cũng cần bản nháp.
    await queryRunner.query(`
      INSERT INTO invoices (booking_id, invoice_no, amount, deposit_amount, issued_at, billing_name, billing_email, billing_phone)
      SELECT b.id, CONCAT('INV-', YEAR(b.created_at + INTERVAL 7 HOUR), '-', LPAD(b.id, GREATEST(6, LENGTH(b.id)), '0')),
             b.total_amount + b.deposit_amount, b.deposit_amount, NULL, u.full_name, u.email, u.phone
        FROM bookings b JOIN users u ON u.id = b.user_id
       WHERE b.status IN ('HOLD', 'PENDING_PAYMENT')
         AND NOT EXISTS (SELECT 1 FROM invoices i WHERE i.booking_id = b.id)`);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DELETE FROM invoices WHERE paid_at IS NULL`);
    await queryRunner.query(`
      ALTER TABLE invoices
        DROP COLUMN note, DROP COLUMN billing_phone, DROP COLUMN billing_email, DROP COLUMN billing_address,
        DROP COLUMN billing_tax_code, DROP COLUMN billing_company, DROP COLUMN billing_name, DROP COLUMN paid_at,
        MODIFY COLUMN issued_at DATETIME(3) NOT NULL`);
  }
}
