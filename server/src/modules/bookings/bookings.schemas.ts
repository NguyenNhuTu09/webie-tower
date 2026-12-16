import { z } from 'zod';
import { pageQuerySchema } from '../../common/pagination.js';
import { BookingStatus, BookingType, PeriodUnit } from './booking.entity.js';
import { hourlyBlockIssue, isValidDate, MAX_PERIOD_COUNT } from './booking-period.js';

const dateSchema = z
  .string()
  .refine(isValidDate, 'Ngày phải có dạng YYYY-MM-DD và là ngày có thật');

/** Kỳ thuê: ngày bắt đầu (giờ Việt Nam), đơn vị, số kỳ. */
const periodShape = {
  /** Ngày bắt đầu thuê theo giờ Việt Nam, dạng YYYY-MM-DD. */
  startDate: dateSchema,
  periodUnit: z.enum(PeriodUnit),
  periodCount: z.coerce.number().int().min(1),
};

/** HOUR cần startHour và khoảng giờ nằm trọn trong giờ mở cửa; đơn vị khác không gửi startHour. */
function checkStartHour(
  value: { periodUnit?: PeriodUnit; periodCount?: number; startHour?: number },
  ctx: z.RefinementCtx,
): void {
  if (value.periodUnit === PeriodUnit.HOUR) {
    if (value.startHour === undefined) {
      ctx.addIssue({ code: 'custom', path: ['startHour'], message: 'Đặt theo giờ cần startHour' });
      return;
    }
    const issue = hourlyBlockIssue(value.startHour, value.periodCount ?? 1);
    if (issue) ctx.addIssue({ code: 'custom', path: ['startHour'], message: issue });
  } else if (value.startHour !== undefined) {
    ctx.addIssue({ code: 'custom', path: ['startHour'], message: 'startHour chỉ dùng khi periodUnit là HOUR' });
  }
}

function checkPeriodCount(
  value: { periodUnit?: PeriodUnit; periodCount?: number },
  ctx: z.RefinementCtx,
): void {
  if (!value.periodUnit || value.periodCount === undefined) return;
  const max = MAX_PERIOD_COUNT[value.periodUnit];
  if (value.periodCount > max) {
    ctx.addIssue({
      code: 'custom',
      path: ['periodCount'],
      message: `Tối đa ${max} kỳ cho đơn vị ${value.periodUnit}`,
    });
  }
}

export const bookingRequestSchema = z
  .object({
    /** SEAT: thuê một ghế (cần seatId). ROOM: thuê nguyên phòng (không gửi seatId). */
    bookingType: z.enum(BookingType),
    roomId: z.number().int().positive(),
    seatId: z.number().int().positive().optional(),
    ...periodShape,
    periodCount: z.number().int().min(1),
    /** Giờ bắt đầu (0–23, giờ Việt Nam), chỉ khi periodUnit = HOUR. */
    startHour: z.number().int().min(0).max(23).optional(),
  })
  .superRefine((value, ctx) => {
    if (value.bookingType === BookingType.SEAT && value.seatId === undefined) {
      ctx.addIssue({
        code: 'custom',
        path: ['seatId'],
        message: 'Thuê ghế cần seatId',
      });
    }
    if (value.bookingType === BookingType.ROOM && value.seatId !== undefined) {
      ctx.addIssue({
        code: 'custom',
        path: ['seatId'],
        message: 'Thuê nguyên phòng không gửi seatId',
      });
    }
    checkPeriodCount(value, ctx);
    checkStartHour(value, ctx);
  });
export type BookingRequest = z.infer<typeof bookingRequestSchema>;

/**
 * Khoảng thời gian cần xem: hoặc gửi kỳ thuê (startDate + periodUnit + periodCount, giống khi đặt),
 * hoặc gửi from / to (ngày đầu và ngày cuối, tính cả hai ngày).
 */
export const availabilityQuerySchema = z
  .object({
    startDate: dateSchema.optional(),
    periodUnit: z.enum(PeriodUnit).optional(),
    periodCount: periodShape.periodCount.optional(),
    from: dateSchema.optional(),
    to: dateSchema.optional(),
  })
  .superRefine((value, ctx) => {
    const byPeriod =
      value.startDate !== undefined &&
      value.periodUnit !== undefined &&
      value.periodCount !== undefined;
    const byRange = value.from !== undefined && value.to !== undefined;
    if (byPeriod === byRange) {
      ctx.addIssue({
        code: 'custom',
        path: [],
        message: 'Gửi startDate + periodUnit + periodCount, hoặc from + to',
      });
    }
    if (value.periodUnit === PeriodUnit.HOUR) {
      ctx.addIssue({
        code: 'custom',
        path: ['periodUnit'],
        message: 'Lịch theo giờ xem ở GET /rooms/:id/hours',
      });
    }
    if (byRange && value.from! > value.to!) {
      ctx.addIssue({
        code: 'custom',
        path: ['to'],
        message: 'to phải bằng hoặc sau from',
      });
    }
    checkPeriodCount(value, ctx);
  });
export type AvailabilityQuery = z.infer<typeof availabilityQuerySchema>;

export enum MyBookingsFilter {
  /** Đang giữ chỗ / chờ thanh toán, chưa hết hạn giữ chỗ. */
  PENDING = 'pending',
  /** ACTIVE và chưa kết thúc (gồm cả booking sắp bắt đầu). */
  ACTIVE = 'active',
  /** ACTIVE và kết thúc trong 7 ngày tới. */
  EXPIRING = 'expiring',
  /** Đã kết thúc, đã hủy, hoặc giữ chỗ đã quá hạn. */
  HISTORY = 'history',
}

export const myBookingsQuerySchema = pageQuerySchema.extend({
  filter: z.enum(MyBookingsFilter).optional(),
});
export type MyBookingsQuery = z.infer<typeof myBookingsQuerySchema>;

export const cancelBookingSchema = z.object({
  reason: z.string().trim().min(1).max(255).optional(),
});
export type CancelBooking = z.infer<typeof cancelBookingSchema>;

export const refundDepositSchema = z.object({
  /** vd. "Khấu trừ 500.000đ sửa bàn", "Chuyển khoản VCB 16/12". */
  note: z.string().trim().min(1).max(255).optional(),
});
export type RefundDeposit = z.infer<typeof refundDepositSchema>;

export const renewBookingSchema = z
  .object({
    /** Bỏ trống: giữ đơn vị của booking cũ. */
    periodUnit: z.enum(PeriodUnit).optional(),
    /** Bỏ trống: giữ số kỳ của booking cũ (hoặc 1 nếu đổi đơn vị). */
    periodCount: z.number().int().min(1).optional(),
  })
  .superRefine(checkPeriodCount);
export type RenewBooking = z.infer<typeof renewBookingSchema>;

/** Lịch theo giờ của một ngày: GET /rooms/:id/hours. */
export const hoursQuerySchema = z.object({
  /** Ngày cần xem, giờ Việt Nam, YYYY-MM-DD. */
  date: dateSchema,
  /** Xem lịch của một ghế; bỏ trống: lịch thuê nguyên phòng. */
  seatId: z.coerce.number().int().positive().optional(),
});
export type HoursQuery = z.infer<typeof hoursQuerySchema>;

export const staffBookingsQuerySchema = pageQuerySchema.extend({
  buildingId: z.coerce.number().int().positive().optional(),
  roomId: z.coerce.number().int().positive().optional(),
  userId: z.coerce.number().int().positive().optional(),
  status: z.enum(BookingStatus).optional(),
  /** Booking còn dùng trong khoảng from..to (YYYY-MM-DD, giờ Việt Nam, tính cả hai ngày). */
  from: dateSchema.optional(),
  to: dateSchema.optional(),
  /** Tìm theo email hoặc họ tên khách. */
  q: z.string().trim().min(1).max(100).optional(),
});
export type StaffBookingsQuery = z.infer<typeof staffBookingsQuerySchema>;

export const tenantsQuerySchema = pageQuerySchema.extend({
  q: z.string().trim().min(1).max(100).optional(),
});
export type TenantsQuery = z.infer<typeof tenantsQuerySchema>;
