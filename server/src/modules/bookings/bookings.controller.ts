import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import { Authenticate, CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiConflictResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { idParamSchema } from '../../common/id-param.js';
import { BuildingsPolicy } from '../buildings/buildings.policy.js';
import type { User } from '../users/user.entity.js';
import {
  availabilityQuerySchema,
  bookingRequestSchema,
  cancelBookingSchema,
  hoursQuerySchema,
  myBookingsQuerySchema,
  refundDepositSchema,
  renewBookingSchema,
  staffBookingsQuerySchema,
  tenantsQuerySchema,
  type RefundDeposit,
  type RenewBooking,
  type StaffBookingsQuery,
  type TenantsQuery,
  type AvailabilityQuery,
  type BookingRequest,
  type CancelBooking,
  type HoursQuery,
  type MyBookingsQuery,
} from './bookings.schemas.js';
import { BookingsService } from './bookings.service.js';

const PRICE_ERRORS =
  'START_DATE_IN_PAST, START_DATE_TOO_FAR, START_TIME_IN_PAST (theo giờ), SEAT_NOT_IN_ROOM, ROOM_NOT_WHOLE_RENTABLE, ' +
  'PRICE_NOT_AVAILABLE: chỗ này không bán theo đơn vị thời gian đã chọn';

@ApiTags('Bookings')
@ApiBearerAuth()
@Controller()
export class BookingsController {
  constructor(private readonly bookings: BookingsService) {}

  @Get('rooms/:id/availability')
  @Authenticate({ optional: true })
  @Can.Anyone()
  @ApiOperation({
    summary:
      'Tình trạng trống của từng ghế và cả phòng trong một khoảng thời gian (không cần đăng nhập)',
    description:
      'Gửi kỳ thuê (startDate, periodUnit, periodCount) giống khi đặt, hoặc from / to (YYYY-MM-DD, tính cả hai ngày). ' +
      'Ngày tính theo giờ Việt Nam; startAt / endAt trả về là UTC.',
  })
  availability(
    @CurrentUser() viewer: User | null,
    @Param('id', { schema: idParamSchema }) id: number,
    @Query({ schema: availabilityQuerySchema }) query: AvailabilityQuery,
  ) {
    return this.bookings.availability(viewer, id, query);
  }

  @Get('rooms/:id/hours')
  @Authenticate({ optional: true })
  @Can.Anyone()
  @ApiOperation({
    summary: 'Lịch theo giờ của một ngày: từng khung 1 tiếng còn trống hay không (không cần đăng nhập)',
    description:
      'Khung giờ mở cửa 08:00–12:00 và 13:00–21:00 giờ Việt Nam. Không gửi seatId: lịch thuê nguyên phòng. ' +
      'Đặt bằng POST /bookings với periodUnit HOUR, startDate, startHour và periodCount = số giờ liền nhau.',
  })
  hours(
    @CurrentUser() viewer: User | null,
    @Param('id', { schema: idParamSchema }) id: number,
    @Query({ schema: hoursQuerySchema }) query: HoursQuery,
  ) {
    return this.bookings.hours(viewer, id, query);
  }

  @Post('bookings/quote')
  @HttpCode(200)
  @Authenticate({ optional: true })
  @Can.Anyone()
  @ApiOperation({
    summary: 'Tính tiền trước khi đặt, không giữ chỗ (không cần đăng nhập)',
    description:
      'Giá lấy từ database. available cho biết chỗ còn trống tại lúc báo giá.',
  })
  @ApiBadRequestResponse({ description: PRICE_ERRORS })
  @ApiConflictResponse({ description: 'ROOM_NOT_BOOKABLE, SEAT_NOT_BOOKABLE' })
  quote(
    @CurrentUser() viewer: User | null,
    @Body({ schema: bookingRequestSchema }) body: BookingRequest,
  ) {
    return this.bookings.quote(viewer, body);
  }

  @Post('bookings')
  @Can.Anyone()
  @ApiOperation({
    summary: 'Đặt ghế hoặc nguyên phòng (User): tạo booking HOLD',
    description:
      'Chỗ được giữ trong BOOKING_HOLD_MINUTES phút (holdExpiresAt); quá hạn mà chưa thanh toán thì chỗ được nhả. ' +
      'Mỗi người giữ tối đa 3 booking chưa thanh toán cùng lúc.',
  })
  @ApiBadRequestResponse({ description: PRICE_ERRORS })
  @ApiForbiddenResponse({ description: 'Admin / Manager không đặt chỗ' })
  @ApiConflictResponse({
    description:
      'SEAT_ALREADY_BOOKED, ROOM_NOT_AVAILABLE, ROOM_NOT_BOOKABLE, SEAT_NOT_BOOKABLE, TOO_MANY_HOLDS',
  })
  create(
    @CurrentUser() viewer: User,
    @Body({ schema: bookingRequestSchema }) body: BookingRequest,
  ) {
    return this.bookings.create(viewer, body);
  }

  @Post('bookings/:id/renew')
  @Can.Anyone()
  @ApiOperation({
    summary:
      'Gia hạn booking của mình: tạo booking HOLD nối tiếp, rồi thanh toán như booking thường',
    description:
      'Booking mới cùng ghế / phòng, bắt đầu đúng lúc booking cũ kết thúc, renewedFromId = id cũ, giá theo bảng giá hiện tại. ' +
      'Bỏ trống body: giữ nguyên đơn vị và số kỳ cũ.',
  })
  @ApiNotFoundResponse({
    description: 'Không có, hoặc không phải booking của mình',
  })
  @ApiConflictResponse({
    description:
      'BOOKING_NOT_RENEWABLE (không ACTIVE), ALREADY_RENEWED, SEAT_ALREADY_BOOKED / ROOM_NOT_AVAILABLE (đã có người đặt nối tiếp), TOO_MANY_HOLDS',
  })
  renew(
    @CurrentUser() viewer: User,
    @Param('id', { schema: idParamSchema }) id: number,
    @Body({ schema: renewBookingSchema }) body: RenewBooking,
  ) {
    return this.bookings.renew(viewer, id, body);
  }

  @Get('bookings')
  @Can(BuildingsPolicy, 'manageAny')
  @ApiOperation({
    summary: 'Danh sách booking (Admin: mọi tòa; Manager: tòa của mình)',
    description:
      'Lọc theo tòa, phòng, khách, trạng thái, khoảng ngày (from / to); q tìm theo email hoặc họ tên khách.',
  })
  listForStaff(
    @CurrentUser() viewer: User,
    @Query({ schema: staffBookingsQuerySchema }) query: StaffBookingsQuery,
  ) {
    return this.bookings.listForStaff(viewer, query);
  }

  @Get('buildings/:id/tenants')
  @Can(BuildingsPolicy, 'manageAny')
  @ApiOperation({
    summary:
      'Khách đang thuê / đang giữ chỗ trong tòa (Admin; Manager chỉ tòa của mình)',
    description: 'q tìm theo email, họ tên, số điện thoại.',
  })
  @ApiForbiddenResponse({ description: 'Không quản lý tòa này' })
  tenants(
    @CurrentUser() viewer: User,
    @Param('id', { schema: idParamSchema }) id: number,
    @Query({ schema: tenantsQuerySchema }) query: TenantsQuery,
  ) {
    return this.bookings.tenantsOf(viewer, id, query);
  }

  @Get('bookings/me')
  @Can.Anyone()
  @ApiOperation({
    summary: 'Booking của tôi',
    description:
      'filter: pending (đang giữ chỗ / chờ thanh toán), active (đang thuê hoặc sắp bắt đầu), ' +
      'expiring (kết thúc trong 7 ngày), history (đã kết thúc, đã hủy, giữ chỗ quá hạn). Bỏ trống: tất cả.',
  })
  listMine(
    @CurrentUser() viewer: User,
    @Query({ schema: myBookingsQuerySchema }) query: MyBookingsQuery,
  ) {
    return this.bookings.listMine(viewer, query);
  }

  @Get('bookings/:id')
  @Can.Anyone()
  @ApiOperation({
    summary: 'Chi tiết booking (chủ booking, Admin, Manager của tòa)',
  })
  @ApiNotFoundResponse({ description: 'Không có, hoặc không có quyền xem' })
  get(
    @CurrentUser() viewer: User,
    @Param('id', { schema: idParamSchema }) id: number,
  ) {
    return this.bookings.getVisible(viewer, id);
  }

  @Post('bookings/:id/cancel')
  @HttpCode(200)
  @Can.Anyone()
  @ApiOperation({
    summary: 'Hủy booking',
    description:
      'Chủ booking hủy được khi còn HOLD / PENDING_PAYMENT. Admin hủy mọi booking, Manager hủy booking trong tòa của mình, ' +
      'kể cả booking đã thanh toán (ghi nhận hoàn tiền ở bước Payments).',
  })
  @ApiNotFoundResponse({ description: 'Không có, hoặc không có quyền' })
  @ApiConflictResponse({ description: 'BOOKING_NOT_CANCELLABLE' })
  cancel(
    @CurrentUser() viewer: User,
    @Param('id', { schema: idParamSchema }) id: number,
    @Body({ schema: cancelBookingSchema }) body: CancelBooking,
  ) {
    return this.bookings.cancel(viewer, id, body.reason);
  }

  @Post('bookings/:id/deposit-refund')
  @HttpCode(200)
  @Can.Anyone()
  @ApiOperation({
    summary: 'Ghi nhận đã hoàn tiền cọc (Admin; Manager trong tòa của mình)',
    description:
      'Booking phải có cọc đã thanh toán và đã kết thúc (EXPIRED) hoặc bị hủy. Hoàn cả lần thanh toán của booking đã hủy ' +
      '(POST /payments/:id/mark-refunded) thì cọc được ghi nhận hoàn luôn.',
  })
  @ApiNotFoundResponse({ description: 'Không có, hoặc không có quyền' })
  @ApiConflictResponse({ description: 'DEPOSIT_NOT_REFUNDABLE, DEPOSIT_ALREADY_REFUNDED' })
  refundDeposit(
    @CurrentUser() viewer: User,
    @Param('id', { schema: idParamSchema }) id: number,
    @Body({ schema: refundDepositSchema }) body: RefundDeposit,
  ) {
    return this.bookings.refundDeposit(viewer, id, body.note);
  }
}
