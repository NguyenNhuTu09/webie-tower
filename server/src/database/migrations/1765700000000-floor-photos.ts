import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Ảnh phối cảnh của tầng (danh sách JSON { image, caption, forHall }). */
export class FloorPhotos1765700000000 implements MigrationInterface {
  name = 'FloorPhotos1765700000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE floors ADD COLUMN photos LONGTEXT NULL AFTER facade_shape`);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE floors DROP COLUMN photos`);
  }
}
