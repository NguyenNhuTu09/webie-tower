// Kiểm tra kết nối MySQL bằng các biến DB_* trong server/.env
// Chạy: npm run db:check
import mysql from 'mysql2/promise';

try {
  process.loadEnvFile();
} catch {
  console.warn('Không tìm thấy server/.env, dùng biến môi trường của hệ thống.');
}

const config = {
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT ?? 3306),
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  connectTimeout: 10_000,
};

const missing = ['DB_HOST', 'DB_NAME', 'DB_USER', 'DB_PASSWORD'].filter(
  (key) => !process.env[key],
);
if (missing.length > 0) {
  console.error(`Thiếu biến trong .env: ${missing.join(', ')}`);
  process.exit(1);
}

const HINTS = {
  ETIMEDOUT:
    'Hết thời gian chờ: máy chủ MySQL không nhận kết nối từ IP của bạn. Vào cPanel > Remote MySQL và thêm IP public của máy bạn.',
  ECONNREFUSED:
    'Máy chủ từ chối kết nối: sai DB_HOST / DB_PORT, hoặc nhà cung cấp chưa mở MySQL cho kết nối từ xa.',
  ENOTFOUND: 'Không tìm thấy máy chủ: kiểm tra lại DB_HOST.',
  ER_ACCESS_DENIED_ERROR:
    'Sai tài khoản / mật khẩu, hoặc IP của bạn chưa được thêm trong cPanel > Remote MySQL.',
  ER_DBACCESS_DENIED_ERROR:
    'User chưa được gán vào database: cPanel > MySQL Databases > Add User To Database, chọn ALL PRIVILEGES.',
  ER_BAD_DB_ERROR:
    'Database không tồn tại: kiểm tra DB_NAME (cPanel thêm tiền tố tên tài khoản, ví dụ webieco2_...).',
};

console.log(
  `Đang kết nối ${config.user}@${config.host}:${config.port}/${config.database} ...`,
);

let connection;
try {
  connection = await mysql.createConnection(config);
  const [rows] = await connection.query(
    'SELECT VERSION() AS version, DATABASE() AS db, CURRENT_USER() AS user, NOW() AS serverTime',
  );
  const [tables] = await connection.query('SHOW TABLES');
  const info = rows[0];
  console.log('Kết nối MySQL thành công.');
  console.log(`  Phiên bản MySQL : ${info.version}`);
  console.log(`  Database        : ${info.db}`);
  console.log(`  Tài khoản       : ${info.user}`);
  console.log(`  Giờ máy chủ     : ${info.serverTime}`);
  console.log(`  Số bảng hiện có : ${tables.length}`);
} catch (error) {
  console.error('Kết nối MySQL THẤT BẠI.');
  console.error(`  Mã lỗi : ${error.code ?? 'không rõ'}`);
  console.error(`  Chi tiết: ${error.message}`);
  if (HINTS[error.code]) console.error(`  Gợi ý  : ${HINTS[error.code]}`);
  process.exitCode = 1;
} finally {
  await connection?.end();
}
