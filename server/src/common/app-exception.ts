import { HttpException, HttpStatus } from '@nestjs/common';

/** Lỗi nghiệp vụ có errorCode riêng cho frontend: throw new AppException(409, 'SEAT_ALREADY_BOOKED', '...'). */
export class AppException extends HttpException {
  constructor(status: HttpStatus, errorCode: string, message: string) {
    super({ message, errorCode }, status);
  }
}
