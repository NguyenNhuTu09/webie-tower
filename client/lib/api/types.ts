/**
 * Kiểu dữ liệu backend trả về.
 *
 * Swagger của backend chỉ mô tả body / query gửi lên (xem schema.d.ts, sinh bằng `npm run gen:api`),
 * chưa mô tả response, nên kiểu response viết tay ở đây, khớp với các mapper trong server/src.
 * Mỗi bước thêm kiểu cho nhóm API mà bước đó gắn vào.
 */

export type UserRole = 'ADMIN' | 'MANAGER' | 'USER';
export type UserStatus = 'ACTIVE' | 'LOCKED';

/** server/src/modules/users/user.mapper.ts */
export interface User {
  id: number;
  email: string;
  fullName: string;
  phone: string | null;
  role: UserRole;
  status: UserStatus;
  /** ISO 8601, UTC */
  createdAt: string;
}

/** POST /auth/refresh */
export interface TokenPair {
  accessToken: string;
  refreshToken: string;
  /** Số giây access token còn hiệu lực */
  expiresIn: number;
}

/** POST /auth/login, POST /auth/register */
export interface AuthResponse extends TokenPair {
  user: User;
}

/** server/src/common/pagination.ts */
export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
}

/** Định dạng lỗi chung: server/src/common/http-exception.filter.ts */
export interface ErrorBody {
  statusCode: number;
  message: string | string[];
  errorCode: string;
}

/** GET /health (khi database hỏng, backend trả 503 với errorCode DATABASE_UNAVAILABLE) */
export interface HealthStatus {
  status: 'ok';
  database: 'up';
  timestamp: string;
}
