import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Phòng gộp: một phòng "hội trường" gồm nhiều phòng con cùng tầng (vách di động).
 * Đặt hội trường thì khóa các phòng con và ngược lại. rooms.plan_image là ảnh tầng
 * riêng khi hiển thị bố trí của phòng này (vd. ảnh tầng 7 dạng hội trường).
 */
export class RoomCombines1765500000000 implements MigrationInterface {
  name = 'RoomCombines1765500000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE room_combines (
        hall_room_id INT UNSIGNED NOT NULL,
        part_room_id INT UNSIGNED NOT NULL,
        PRIMARY KEY (hall_room_id, part_room_id),
        KEY idx_room_combines_part (part_room_id),
        CONSTRAINT fk_room_combines_hall FOREIGN KEY (hall_room_id) REFERENCES rooms (id) ON DELETE CASCADE,
        CONSTRAINT fk_room_combines_part FOREIGN KEY (part_room_id) REFERENCES rooms (id) ON DELETE CASCADE,
        CONSTRAINT chk_room_combines_self CHECK (hall_room_id <> part_room_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`);
    await queryRunner.query(`ALTER TABLE rooms ADD COLUMN plan_image LONGTEXT NULL AFTER plan_shape`);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE rooms DROP COLUMN plan_image`);
    await queryRunner.query(`DROP TABLE room_combines`);
  }
}
