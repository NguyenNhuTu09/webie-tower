import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Mở thuê theo năm cho các chỗ đang bán theo tháng mà chưa có giá năm: giá năm = 12 tháng giảm 10%,
 * làm tròn tới 100.000 ₫. Chỉ điền ô đang trống, không đụng giá năm quản trị đã nhập.
 * Phải khớp YEARLY_DISCOUNT trong seed-webie-tower.ts.
 */
export class YearlyPrices1765800000000 implements MigrationInterface {
  name = 'YearlyPrices1765800000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    for (const table of ['rooms', 'seats']) {
      await queryRunner.query(
        `UPDATE ${table} SET price_year = ROUND(price_month * 12 * 0.9 / 100000) * 100000
          WHERE price_year IS NULL AND price_month IS NOT NULL`,
      );
    }
  }

  async down(): Promise<void> {
    // Không biết ô nào được điền bởi migration này, nên không xóa giá năm khi revert.
  }
}
