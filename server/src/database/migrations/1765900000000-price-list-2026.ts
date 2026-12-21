import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Bảng giá 2026 cho tòa Webie Tower ("Bảng giá Webie Tower: đánh giá và đề xuất", 17/12/2026):
 * - Văn phòng tầng 4–6: giá tháng = hợp đồng 6 tháng, giá năm = 12 × giá tháng của hợp đồng 12 tháng.
 * - VP 4.02 / 4.03 bán cho 4 chỗ thay vì 6.
 * - Văn phòng trọn tầng F05 / F06 cọc 2 tháng (cột mới rooms.deposit_months, NULL = theo DEPOSIT_MONTHS).
 * - Hội trường tầng 7: 900.000 ₫/giờ (trước 1.500.000), tối thiểu 2 giờ (luật trong booking-pricing.ts).
 * Hot desk, phòng họp, box họp giữ giá. Chỉ đụng các phòng của tòa "Webie Tower" theo plan_key.
 */
const ROOMS: Array<{ key: string; month?: number; year?: number; hour?: number; capacity?: number; depositMonths?: number }> = [
  { key: 'F04_OFFICE_01', month: 26_000_000, year: 288_000_000 },
  { key: 'F04_OFFICE_02', month: 14_000_000, year: 156_000_000, capacity: 4 },
  { key: 'F04_OFFICE_03', month: 14_500_000, year: 162_000_000, capacity: 4 },
  { key: 'F05_OFFICE_01', month: 46_000_000, year: 504_000_000, depositMonths: 2 },
  { key: 'F06_OFFICE_01', month: 46_000_000, year: 504_000_000, depositMonths: 2 },
  { key: 'F07_HALL_04', hour: 900_000 },
];

/** Giá trước bảng giá 2026, để revert. */
const PREVIOUS: Record<string, { month?: number; year?: number; hour?: number; capacity?: number }> = {
  F04_OFFICE_01: { month: 22_000_000, year: 237_600_000 },
  F04_OFFICE_02: { month: 12_000_000, year: 129_600_000, capacity: 6 },
  F04_OFFICE_03: { month: 12_500_000, year: 135_000_000, capacity: 6 },
  F05_OFFICE_01: { month: 42_000_000, year: 453_600_000 },
  F06_OFFICE_01: { month: 42_000_000, year: 453_600_000 },
  F07_HALL_04: { hour: 1_500_000 },
};

const WEBIE_ROOMS = `SELECT r.id FROM rooms r JOIN floors f ON f.id = r.floor_id JOIN buildings b ON b.id = f.building_id
  WHERE b.name = 'Webie Tower' AND r.plan_key = ?`;

async function apply(queryRunner: QueryRunner, key: string, values: { month?: number; year?: number; hour?: number; capacity?: number; depositMonths?: number | null }) {
  const sets: string[] = [];
  const params: unknown[] = [];
  if (values.month !== undefined) (sets.push('price_month = ?'), params.push(values.month));
  if (values.year !== undefined) (sets.push('price_year = ?'), params.push(values.year));
  if (values.hour !== undefined) (sets.push('price_hour = ?'), params.push(values.hour));
  if (values.capacity !== undefined) (sets.push('capacity = ?'), params.push(values.capacity));
  if (values.depositMonths !== undefined) (sets.push('deposit_months = ?'), params.push(values.depositMonths));
  if (sets.length === 0) return;
  // MariaDB không cho UPDATE bảng có trong subquery của chính nó, nên bọc thêm một lớp.
  await queryRunner.query(`UPDATE rooms SET ${sets.join(', ')} WHERE id IN (SELECT id FROM (${WEBIE_ROOMS}) AS t)`, [...params, key]);
}

export class PriceList20261765900000000 implements MigrationInterface {
  name = 'PriceList20261765900000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE rooms ADD COLUMN deposit_months TINYINT UNSIGNED NULL AFTER price_year`);
    for (const room of ROOMS) await apply(queryRunner, room.key, room);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    for (const [key, values] of Object.entries(PREVIOUS)) await apply(queryRunner, key, values);
    await queryRunner.query(`ALTER TABLE rooms DROP COLUMN deposit_months`);
  }
}
