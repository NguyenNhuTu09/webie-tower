import type { MigrationInterface, QueryRunner } from 'typeorm';

const TABLE_OPTIONS =
  'ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci';

/**
 * Toàn bộ bảng của MVP theo class diagram v2 (bản 3 vai trò, tiền là số nguyên VND).
 * Check-in, dịch vụ kèm và danh sách chờ (giai đoạn 2) sẽ có migration riêng.
 */
export class InitialSchema1765100000000 implements MigrationInterface {
  name = 'InitialSchema1765100000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE users (
        id INT UNSIGNED NOT NULL AUTO_INCREMENT,
        email VARCHAR(255) NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        full_name VARCHAR(120) NOT NULL,
        phone VARCHAR(20) NULL,
        role ENUM('ADMIN','MANAGER','USER') NOT NULL DEFAULT 'USER',
        status ENUM('ACTIVE','LOCKED') NOT NULL DEFAULT 'ACTIVE',
        created_at DATETIME(3) NOT NULL,
        updated_at DATETIME(3) NOT NULL,
        PRIMARY KEY (id),
        UNIQUE KEY uq_users_email (email)
      ) ${TABLE_OPTIONS}`);

    await queryRunner.query(`
      CREATE TABLE refresh_tokens (
        id VARCHAR(128) NOT NULL,
        family_id VARCHAR(128) NOT NULL,
        user_id VARCHAR(36) NOT NULL,
        created_at DATETIME(3) NOT NULL,
        expires_at DATETIME(3) NOT NULL,
        family_expires_at DATETIME(3) NOT NULL,
        used_at DATETIME(3) NULL,
        claims LONGTEXT NULL,
        PRIMARY KEY (id),
        KEY idx_refresh_tokens_family (family_id),
        KEY idx_refresh_tokens_user (user_id),
        KEY idx_refresh_tokens_family_expires (family_expires_at)
      ) ${TABLE_OPTIONS}`);

    await queryRunner.query(`
      CREATE TABLE refresh_token_revoked_families (
        family_id VARCHAR(128) NOT NULL,
        revoked_at DATETIME(3) NOT NULL,
        PRIMARY KEY (family_id)
      ) ${TABLE_OPTIONS}`);

    await queryRunner.query(`
      CREATE TABLE buildings (
        id INT UNSIGNED NOT NULL AUTO_INCREMENT,
        name VARCHAR(150) NOT NULL,
        address VARCHAR(255) NOT NULL,
        description TEXT NULL,
        status ENUM('ACTIVE','INACTIVE') NOT NULL DEFAULT 'ACTIVE',
        manager_id INT UNSIGNED NULL,
        created_at DATETIME(3) NOT NULL,
        updated_at DATETIME(3) NOT NULL,
        PRIMARY KEY (id),
        KEY idx_buildings_manager (manager_id),
        CONSTRAINT fk_buildings_manager FOREIGN KEY (manager_id)
          REFERENCES users (id) ON DELETE SET NULL
      ) ${TABLE_OPTIONS}`);

    await queryRunner.query(`
      CREATE TABLE floors (
        id INT UNSIGNED NOT NULL AUTO_INCREMENT,
        building_id INT UNSIGNED NOT NULL,
        floor_number INT NOT NULL,
        name VARCHAR(100) NOT NULL,
        created_at DATETIME(3) NOT NULL,
        updated_at DATETIME(3) NOT NULL,
        PRIMARY KEY (id),
        UNIQUE KEY uq_floors_building_number (building_id, floor_number),
        CONSTRAINT fk_floors_building FOREIGN KEY (building_id)
          REFERENCES buildings (id) ON DELETE RESTRICT
      ) ${TABLE_OPTIONS}`);

    await queryRunner.query(`
      CREATE TABLE rooms (
        id INT UNSIGNED NOT NULL AUTO_INCREMENT,
        floor_id INT UNSIGNED NOT NULL,
        name VARCHAR(100) NOT NULL,
        capacity INT UNSIGNED NOT NULL DEFAULT 0,
        layout LONGTEXT NULL,
        status ENUM('ACTIVE','MAINTENANCE','CLOSED') NOT NULL DEFAULT 'ACTIVE',
        is_whole_rentable TINYINT(1) NOT NULL DEFAULT 0,
        price_day INT UNSIGNED NULL,
        price_week INT UNSIGNED NULL,
        price_month INT UNSIGNED NULL,
        price_year INT UNSIGNED NULL,
        created_at DATETIME(3) NOT NULL,
        updated_at DATETIME(3) NOT NULL,
        PRIMARY KEY (id),
        KEY idx_rooms_floor (floor_id),
        CONSTRAINT fk_rooms_floor FOREIGN KEY (floor_id)
          REFERENCES floors (id) ON DELETE RESTRICT
      ) ${TABLE_OPTIONS}`);

    await queryRunner.query(`
      CREATE TABLE seats (
        id INT UNSIGNED NOT NULL AUTO_INCREMENT,
        room_id INT UNSIGNED NOT NULL,
        code VARCHAR(20) NOT NULL,
        pos_x SMALLINT UNSIGNED NOT NULL,
        pos_y SMALLINT UNSIGNED NOT NULL,
        rotation SMALLINT NOT NULL DEFAULT 0,
        status ENUM('AVAILABLE','MAINTENANCE','DISABLED') NOT NULL DEFAULT 'AVAILABLE',
        price_day INT UNSIGNED NULL,
        price_week INT UNSIGNED NULL,
        price_month INT UNSIGNED NULL,
        price_year INT UNSIGNED NULL,
        created_at DATETIME(3) NOT NULL,
        updated_at DATETIME(3) NOT NULL,
        PRIMARY KEY (id),
        UNIQUE KEY uq_seats_room_code (room_id, code),
        UNIQUE KEY uq_seats_room_position (room_id, pos_x, pos_y),
        CONSTRAINT fk_seats_room FOREIGN KEY (room_id)
          REFERENCES rooms (id) ON DELETE RESTRICT
      ) ${TABLE_OPTIONS}`);

    await queryRunner.query(`
      CREATE TABLE bookings (
        id INT UNSIGNED NOT NULL AUTO_INCREMENT,
        user_id INT UNSIGNED NOT NULL,
        booking_type ENUM('SEAT','ROOM') NOT NULL,
        room_id INT UNSIGNED NOT NULL,
        seat_id INT UNSIGNED NULL,
        start_at DATETIME(3) NOT NULL,
        end_at DATETIME(3) NOT NULL,
        period_unit ENUM('DAY','WEEK','MONTH','YEAR') NOT NULL,
        period_count SMALLINT UNSIGNED NOT NULL,
        unit_price INT UNSIGNED NOT NULL,
        total_amount BIGINT UNSIGNED NOT NULL,
        status ENUM('HOLD','PENDING_PAYMENT','ACTIVE','EXPIRED','CANCELLED') NOT NULL DEFAULT 'HOLD',
        hold_expires_at DATETIME(3) NULL,
        renewed_from_id INT UNSIGNED NULL,
        cancelled_at DATETIME(3) NULL,
        cancel_reason VARCHAR(255) NULL,
        created_at DATETIME(3) NOT NULL,
        updated_at DATETIME(3) NOT NULL,
        PRIMARY KEY (id),
        KEY idx_bookings_room_window (room_id, status, start_at, end_at),
        KEY idx_bookings_seat_window (seat_id, status, start_at, end_at),
        KEY idx_bookings_user (user_id, created_at),
        KEY idx_bookings_status_hold (status, hold_expires_at),
        KEY idx_bookings_status_end (status, end_at),
        CONSTRAINT chk_bookings_type CHECK (
          (booking_type = 'SEAT' AND seat_id IS NOT NULL)
          OR (booking_type = 'ROOM' AND seat_id IS NULL)
        ),
        CONSTRAINT chk_bookings_window CHECK (end_at > start_at),
        CONSTRAINT fk_bookings_user FOREIGN KEY (user_id)
          REFERENCES users (id) ON DELETE RESTRICT,
        CONSTRAINT fk_bookings_room FOREIGN KEY (room_id)
          REFERENCES rooms (id) ON DELETE RESTRICT,
        CONSTRAINT fk_bookings_seat FOREIGN KEY (seat_id)
          REFERENCES seats (id) ON DELETE RESTRICT,
        CONSTRAINT fk_bookings_renewed_from FOREIGN KEY (renewed_from_id)
          REFERENCES bookings (id) ON DELETE SET NULL
      ) ${TABLE_OPTIONS}`);

    await queryRunner.query(`
      CREATE TABLE payments (
        id INT UNSIGNED NOT NULL AUTO_INCREMENT,
        booking_id INT UNSIGNED NOT NULL,
        provider VARCHAR(20) NOT NULL,
        order_code VARCHAR(64) NOT NULL,
        provider_txn_id VARCHAR(128) NULL,
        amount BIGINT UNSIGNED NOT NULL,
        status ENUM('PENDING','SUCCESS','FAILED','REFUNDED') NOT NULL DEFAULT 'PENDING',
        checkout_url VARCHAR(1024) NULL,
        paid_at DATETIME(3) NULL,
        raw_payload LONGTEXT NULL,
        created_at DATETIME(3) NOT NULL,
        updated_at DATETIME(3) NOT NULL,
        PRIMARY KEY (id),
        UNIQUE KEY uq_payments_order_code (order_code),
        UNIQUE KEY uq_payments_provider_txn (provider_txn_id),
        KEY idx_payments_booking (booking_id, created_at),
        CONSTRAINT fk_payments_booking FOREIGN KEY (booking_id)
          REFERENCES bookings (id) ON DELETE RESTRICT
      ) ${TABLE_OPTIONS}`);

    await queryRunner.query(`
      CREATE TABLE invoices (
        id INT UNSIGNED NOT NULL AUTO_INCREMENT,
        booking_id INT UNSIGNED NOT NULL,
        invoice_no VARCHAR(32) NOT NULL,
        amount BIGINT UNSIGNED NOT NULL,
        issued_at DATETIME(3) NOT NULL,
        PRIMARY KEY (id),
        UNIQUE KEY uq_invoices_booking (booking_id),
        UNIQUE KEY uq_invoices_no (invoice_no),
        CONSTRAINT fk_invoices_booking FOREIGN KEY (booking_id)
          REFERENCES bookings (id) ON DELETE RESTRICT
      ) ${TABLE_OPTIONS}`);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    for (const table of [
      'invoices',
      'payments',
      'bookings',
      'seats',
      'rooms',
      'floors',
      'buildings',
      'refresh_token_revoked_families',
      'refresh_tokens',
      'users',
    ]) {
      await queryRunner.query(`DROP TABLE IF EXISTS ${table}`);
    }
  }
}
