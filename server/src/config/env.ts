import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z
    .enum(['development', 'production', 'test'])
    .default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  HOST: z.string().min(1).default('127.0.0.1'),
  CLIENT_URL: z.string().min(1).default('http://localhost:3000'),

  DB_HOST: z.string().min(1),
  DB_PORT: z.coerce.number().int().positive().default(3306),
  DB_NAME: z.string().min(1),
  DB_USER: z.string().min(1),
  DB_PASSWORD: z.string(),
  DB_LOGGING: z.stringbool().default(false),

  JWT_ACCESS_SECRET: z
    .string()
    .min(32, 'cần ít nhất 32 ký tự (HS256 yêu cầu khóa >= 32 byte)'),
  JWT_ACCESS_TTL: z
    .string()
    .regex(/^\d+(ms|s|m|h|d|w)$/, 'dạng 15m, 1h, 7d...')
    .default('15m'),
  JWT_REFRESH_TTL: z
    .string()
    .regex(/^\d+(ms|s|m|h|d|w)$/, 'dạng 15m, 1h, 7d...')
    .default('14d'),

  BOOKING_HOLD_MINUTES: z.coerce.number().int().min(1).max(120).default(15),

  // Cổng thanh toán. Hiện chỉ có MOCK (giả lập); PAYOS / VNPAY sẽ thêm sau, đặt trước thì tạm dùng MOCK.
  PAYMENT_PROVIDER: z
    .string()
    .trim()
    .toUpperCase()
    .default('MOCK'),
  // Khóa ký webhook. Để trống: MOCK tự sinh khóa từ JWT_ACCESS_SECRET.
  PAYMENT_CHECKSUM_KEY: z.string().optional(),
  // Trang frontend nhận người dùng quay về sau khi thanh toán.
  PAYMENT_RETURN_URL: z.string().optional(),
  // Địa chỉ công khai của API (vd. https://api.webie.vn) để tạo link thanh toán tuyệt đối.
  // Để trống: checkoutUrl là đường dẫn tương đối /api/...
  API_PUBLIC_URL: z.string().optional(),

  // Mặc định: bật khi chạy local, tắt trên production.
  SWAGGER_ENABLED: z.stringbool().optional(),
});

export type Env = z.infer<typeof envSchema>;
export type DurationString = `${number}${'ms' | 's' | 'm' | 'h' | 'd' | 'w'}`;

let cached: Env | undefined;

/** Biến môi trường đã kiểm tra. Sai hoặc thiếu thì dừng app ngay khi khởi động, kèm danh sách lỗi. */
export function env(): Env {
  if (!cached) {
    const result = envSchema.safeParse(process.env);
    if (!result.success) {
      const lines = result.error.issues
        .map((issue) => `  - ${issue.path.join('.')}: ${issue.message}`)
        .join('\n');
      throw new Error(
        `Biến môi trường không hợp lệ (xem server/.env.example):\n${lines}`,
      );
    }
    cached = result.data;
  }
  return cached;
}

export function isSwaggerEnabled(): boolean {
  const { SWAGGER_ENABLED, NODE_ENV } = env();
  return SWAGGER_ENABLED ?? NODE_ENV !== 'production';
}
