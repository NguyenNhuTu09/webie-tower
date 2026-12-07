import type { DataSourceOptions } from 'typeorm';
import { env } from '../config/env.js';
import { ENTITIES, MIGRATIONS } from './entities.js';

export function buildDataSourceOptions(): DataSourceOptions {
  const config = env();
  return {
    type: 'mariadb',
    host: config.DB_HOST,
    port: config.DB_PORT,
    username: config.DB_USER,
    password: config.DB_PASSWORD,
    database: config.DB_NAME,
    charset: 'utf8mb4_unicode_ci',
    // Đọc / ghi DATETIME theo UTC, bất kể giờ của máy chủ MariaDB.
    timezone: 'Z',
    // BIGINT (tổng tiền) trả về dạng number khi còn an toàn, không thành chuỗi.
    supportBigNumbers: true,
    bigNumberStrings: false,
    entities: ENTITIES,
    migrations: MIGRATIONS,
    // Schema chỉ thay đổi qua migration, không bao giờ tự đồng bộ.
    synchronize: false,
    logging: config.DB_LOGGING ? ['query', 'error'] : ['error'],
  };
}
