// Nạp server/.env vào process.env. Phải là import ĐẦU TIÊN của main.ts (và của
// các script chạy riêng), vì ESM chạy các import theo thứ tự trước thân file:
// module nào đọc env lúc import mà đứng trước file này sẽ thấy env trống.
try {
  process.loadEnvFile();
} catch {
  // Không có .env: dùng biến môi trường của hệ thống (PM2, hosting...).
}
