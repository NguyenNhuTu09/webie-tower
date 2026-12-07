import {
  ArgumentsHost,
  Catch,
  ConflictException,
  HttpException,
  HttpStatus,
  Logger,
  type ExceptionFilter,
} from '@nestjs/common';
import type { Response } from 'express';
import { isForeignKeyViolation, isUniqueViolation } from './db-errors.js';

export interface ErrorBody {
  statusCode: number;
  message: string | string[];
  errorCode: string;
}

/**
 * Một định dạng lỗi duy nhất cho mọi API: { statusCode, message, errorCode }.
 * errorCode là mã cố định để frontend xử lý (vd. SEAT_ALREADY_BOOKED);
 * lỗi không đặt mã riêng thì dùng tên mã HTTP (NOT_FOUND, BAD_REQUEST...).
 */
@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();

    if (isUniqueViolation(exception)) {
      exception = new ConflictException({
        message: 'Dữ liệu bị trùng với một bản ghi đã có',
        errorCode: 'DUPLICATE_ENTRY',
      });
    }

    if (isForeignKeyViolation(exception)) {
      exception = new ConflictException({
        message: 'Bản ghi đang được dữ liệu khác sử dụng nên không thể thay đổi hoặc xóa',
        errorCode: 'RECORD_IN_USE',
      });
    }

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      response.status(status).json(toBody(status, exception.getResponse()));
      return;
    }

    this.logger.error(
      exception instanceof Error ? exception.message : String(exception),
      exception instanceof Error ? exception.stack : undefined,
    );
    const status = HttpStatus.INTERNAL_SERVER_ERROR;
    response.status(status).json({
      statusCode: status,
      message: 'Lỗi hệ thống, vui lòng thử lại sau',
      errorCode: 'INTERNAL_SERVER_ERROR',
    } satisfies ErrorBody);
  }
}

function toBody(status: number, payload: string | object): ErrorBody {
  const fallbackCode = HttpStatus[status] ?? 'ERROR';
  if (typeof payload === 'string') {
    return { statusCode: status, message: payload, errorCode: fallbackCode };
  }
  const { message, errorCode } = payload as {
    message?: string | string[];
    errorCode?: string;
  };
  return {
    statusCode: status,
    message: message ?? fallbackCode,
    errorCode: errorCode ? normalizeCode(errorCode) : fallbackCode,
  };
}

/** 'missing_credentials' -> 'MISSING_CREDENTIALS' cho đồng nhất với mã của ứng dụng. */
function normalizeCode(code: string): string {
  return code.replace(/[^a-zA-Z0-9]+/g, '_').toUpperCase();
}
