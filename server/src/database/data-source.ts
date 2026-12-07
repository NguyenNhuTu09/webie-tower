// DataSource cho TypeORM CLI (migration:run / migration:revert), chạy trên bản đã build:
//   npm run build && npm run migration:revert
import '../load-env.js';
import { DataSource } from 'typeorm';
import { buildDataSourceOptions } from './typeorm.options.js';

export default new DataSource(buildDataSourceOptions());
