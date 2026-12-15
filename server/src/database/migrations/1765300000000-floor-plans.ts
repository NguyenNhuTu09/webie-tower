import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Sơ đồ dạng ảnh: mặt tiền tòa nhà, ảnh isometric từng tầng, vùng bấm của phòng,
 * điểm của ghế; thêm loại phòng, loại ghế và tầng chỉ để xem.
 */
export class FloorPlans1765300000000 implements MigrationInterface {
  name = 'FloorPlans1765300000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE buildings
        ADD COLUMN facade LONGTEXT NULL AFTER description`);
    await queryRunner.query(`
      ALTER TABLE floors
        ADD COLUMN description VARCHAR(500) NULL AFTER name,
        ADD COLUMN is_bookable TINYINT(1) NOT NULL DEFAULT 1 AFTER description,
        ADD COLUMN amenities LONGTEXT NULL AFTER is_bookable,
        ADD COLUMN plan LONGTEXT NULL AFTER amenities,
        ADD COLUMN facade_shape LONGTEXT NULL AFTER plan`);
    await queryRunner.query(`
      ALTER TABLE rooms
        ADD COLUMN type ENUM('HOT_DESK','MEETING','OFFICE','POD','HALL') NOT NULL DEFAULT 'HOT_DESK' AFTER capacity,
        ADD COLUMN plan_key VARCHAR(50) NULL AFTER type,
        ADD COLUMN plan_shape LONGTEXT NULL AFTER plan_key,
        ADD UNIQUE KEY uq_rooms_floor_plan_key (floor_id, plan_key)`);
    // Phòng cho thuê nguyên phòng mà không có ghế lẻ coi là văn phòng.
    await queryRunner.query(`
      UPDATE rooms r SET r.type = 'OFFICE'
       WHERE r.is_whole_rentable = 1
         AND NOT EXISTS (SELECT 1 FROM seats s WHERE s.room_id = r.id)`);
    await queryRunner.query(`
      ALTER TABLE seats
        ADD COLUMN kind ENUM('DESK','WINDOW_BAR') NOT NULL DEFAULT 'DESK' AFTER rotation,
        ADD COLUMN plan_point LONGTEXT NULL AFTER kind`);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE seats DROP COLUMN plan_point, DROP COLUMN kind`);
    await queryRunner.query(`
      ALTER TABLE rooms
        DROP INDEX uq_rooms_floor_plan_key,
        DROP COLUMN plan_shape, DROP COLUMN plan_key, DROP COLUMN type`);
    await queryRunner.query(`
      ALTER TABLE floors
        DROP COLUMN facade_shape, DROP COLUMN plan, DROP COLUMN amenities,
        DROP COLUMN is_bookable, DROP COLUMN description`);
    await queryRunner.query(`ALTER TABLE buildings DROP COLUMN facade`);
  }
}
