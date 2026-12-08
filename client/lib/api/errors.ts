import type { ErrorBody } from './types';

/** Lỗi khi gọi API: lỗi backend trả về (có errorCode) hoặc lỗi mạng (status 0). */
export class ApiError extends Error {
  constructor(
    /** Mã HTTP; 0 = không tới được server */
    readonly status: number,
    /** Mã lỗi cố định của backend, vd. SEAT_ALREADY_BOOKED; NETWORK_ERROR khi không có mạng */
    readonly errorCode: string,
    message: string,
    /** Lỗi validate trả nhiều dòng, dạng "field: thông báo" */
    readonly details: string[] = [],
  ) {
    super(message);
    this.name = 'ApiError';
  }

  static network(cause?: unknown): ApiError {
    const error = new ApiError(0, 'NETWORK_ERROR', MESSAGES.NETWORK_ERROR);
    error.cause = cause;
    return error;
  }

  /** Dựng ApiError từ response lỗi; body không đúng định dạng thì dùng thông báo chung. */
  static fromBody(status: number, body: unknown): ApiError {
    if (isErrorBody(body)) {
      const lines = Array.isArray(body.message) ? body.message : [body.message];
      const message = MESSAGES[body.errorCode] ?? lines[0] ?? fallbackMessage(status);
      return new ApiError(status, body.errorCode, message, lines);
    }
    return new ApiError(status, `HTTP_${status}`, fallbackMessage(status));
  }
}

/**
 * Thông báo tiếng Việt cho mã lỗi mà câu của backend chưa hợp để hiện cho người dùng.
 * Lỗi nghiệp vụ (SEAT_ALREADY_BOOKED, TOO_MANY_HOLDS...) đã có câu tiếng Việt từ backend nên không cần lặp lại ở đây.
 */
const MESSAGES: Record<string, string> = {
  NETWORK_ERROR: 'Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.',
  MISSING_CREDENTIALS: 'Bạn cần đăng nhập để tiếp tục.',
  UNAUTHORIZED: 'Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại.',
  INVALID_REFRESH_TOKEN: 'Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại.',
  FORBIDDEN: 'Bạn không có quyền thực hiện thao tác này.',
  TOO_MANY_REQUESTS: 'Bạn thao tác quá nhanh, vui lòng thử lại sau ít phút.',
  BAD_REQUEST: 'Dữ liệu gửi lên chưa hợp lệ.',
  DATABASE_UNAVAILABLE: 'Hệ thống đang bảo trì, vui lòng thử lại sau.',
};

function fallbackMessage(status: number): string {
  if (status === 401) return MESSAGES.UNAUTHORIZED;
  if (status === 403) return MESSAGES.FORBIDDEN;
  if (status === 404) return 'Không tìm thấy dữ liệu.';
  if (status === 429) return MESSAGES.TOO_MANY_REQUESTS;
  if (status >= 500) return 'Lỗi hệ thống, vui lòng thử lại sau.';
  return 'Có lỗi xảy ra, vui lòng thử lại.';
}

function isErrorBody(body: unknown): body is ErrorBody {
  return (
    typeof body === 'object' &&
    body !== null &&
    typeof (body as ErrorBody).errorCode === 'string' &&
    (typeof (body as ErrorBody).message === 'string' || Array.isArray((body as ErrorBody).message))
  );
}

/** Câu để hiện trong Toast / form cho bất kỳ lỗi nào. */
export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  return 'Có lỗi xảy ra, vui lòng thử lại.';
}
