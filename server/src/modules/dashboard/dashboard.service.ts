import { HttpStatus, Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { AppException } from '../../common/app-exception.js';
import { PeriodUnit } from '../bookings/booking.entity.js';
import {
  addPeriods,
  bookingWindow,
  daysBetween,
  formatDate,
  parseDate,
  vnToday,
} from '../bookings/booking-period.js';
import { occupiesSql, occupyingBookingSql } from '../bookings/occupancy.sql.js';
import { BuildingsService } from '../buildings/buildings.service.js';
import { UserRole, type User } from '../users/user.entity.js';
import type {
  ExpiringQuery,
  RevenueQuery,
  SummaryQuery,
} from './dashboard.schemas.js';

/** Khoảng tối đa cho một lần thống kê, để câu SQL không quét quá nhiều. */
const MAX_RANGE_DAYS = 3 * 366;

export interface DashboardSummary {
  from: string;
  to: string;
  buildingIds: number[] | 'ALL';
  seats: {
    /** Ghế đang mở bán (không tính DISABLED) trong phòng / tòa đang hoạt động. */
    total: number;
    /** Ghế đang có người thuê hoặc giữ chỗ lúc này (kể cả thuê nguyên phòng). */
    occupiedNow: number;
    /** occupiedNow / total, 0..1. */
    occupancyRateNow: number;
    /** Ghế-ngày đã bán (booking đã thanh toán) / ghế-ngày có thể bán trong khoảng from..to, 0..1. */
    occupancyRateInRange: number;
  };
  revenue: {
    /** Tiền thuê đã thu (thanh toán SUCCESS, không tính cọc) trong khoảng, VND. */
    collected: number;
    /** Tiền thuê đã hoàn trong khoảng (thanh toán REFUNDED, không tính cọc), VND. */
    refunded: number;
    /** Tiền cọc thu kèm các thanh toán SUCCESS trong khoảng (không phải doanh thu), VND. */
    deposits: number;
    paymentCount: number;
  };
  /** Booking tạo trong khoảng, theo trạng thái hiện tại. */
  bookingsByStatus: Record<string, number>;
  /** Booking ACTIVE đang dùng lúc này. */
  activeBookingsNow: number;
  /** Khách đang thuê lúc này. */
  tenantsNow: number;
  /** Thanh toán đã nhận nhưng cần hoàn tiền (refundRequired). */
  pendingRefunds: number;
}

export interface RevenuePoint {
  /** YYYY-MM hoặc YYYY-MM-DD theo giờ Việt Nam. */
  period: string;
  collected: number;
  paymentCount: number;
}

/**
 * Số liệu cho Admin (toàn hệ thống hoặc một tòa) và Manager (các tòa mình quản lý).
 * Ngày tháng theo giờ Việt Nam; database lưu UTC nên mọi mốc được đổi sang UTC trước khi truy vấn.
 */
@Injectable()
export class DashboardService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly buildings: BuildingsService,
  ) {}

  async summary(
    viewer: User,
    query: SummaryQuery,
    now = new Date(),
  ): Promise<DashboardSummary> {
    const scope = await this.scope(viewer, query.buildingId);
    const range = resolveRange(query.from, query.to, now);
    const base = {
      from: range.from,
      to: range.to,
      buildingIds: scope.ids ?? ('ALL' as const),
    };
    if (scope.ids?.length === 0) return { ...base, ...EMPTY_SUMMARY };

    const filter = scope.sql('bd');
    const seatScope = `FROM seats s
        JOIN rooms r ON r.id = s.room_id
        JOIN floors f ON f.id = r.floor_id
        JOIN buildings bd ON bd.id = f.building_id
       WHERE s.status <> 'DISABLED' AND r.status = 'ACTIVE' AND bd.status = 'ACTIVE' ${filter.where}`;

    const [seatRow] = await this.dataSource.query<
      Array<Record<string, unknown>>
    >(
      `SELECT COUNT(*) AS total,
              SUM(EXISTS (
                SELECT 1 FROM bookings ob
                 WHERE ${occupiesSql('ob', 's.room_id', 's.id')}
                   AND ob.start_at <= ? AND ob.end_at > ? AND ${occupyingBookingSql('ob')}
              )) AS occupied
         ${seatScope}`,
      [now, now, now, ...filter.params],
    );
    const totalSeats = Number(seatRow.total);
    const occupiedNow = Number(seatRow.occupied ?? 0);

    // Ghế-giây đã bán trong khoảng: booking đã thanh toán (ACTIVE / EXPIRED) giao với khoảng;
    // thuê nguyên phòng tính bằng số ghế của phòng.
    const rangeSeconds =
      (range.endAt.getTime() - range.startAt.getTime()) / 1000;
    const [soldRow] = await this.dataSource.query<
      Array<{ sold: string | number | null }>
    >(
      `SELECT SUM(
                TIMESTAMPDIFF(SECOND, GREATEST(b.start_at, ?), LEAST(b.end_at, ?))
                * IF(b.seat_id IS NULL, (SELECT COUNT(*) FROM seats rs WHERE rs.room_id = b.room_id AND rs.status <> 'DISABLED'), 1)
              ) AS sold
         FROM bookings b
         JOIN rooms r ON r.id = b.room_id
         JOIN floors f ON f.id = r.floor_id
         JOIN buildings bd ON bd.id = f.building_id
        WHERE b.status IN ('ACTIVE', 'EXPIRED') AND b.start_at < ? AND b.end_at > ? ${filter.where}`,
      [
        range.startAt,
        range.endAt,
        range.endAt,
        range.startAt,
        ...filter.params,
      ],
    );
    const sold = Number(soldRow.sold ?? 0);

    const paymentScope = `FROM payments p
         JOIN bookings b ON b.id = p.booking_id
         JOIN rooms r ON r.id = b.room_id
         JOIN floors f ON f.id = r.floor_id
         JOIN buildings bd ON bd.id = f.building_id
        WHERE p.paid_at >= ? AND p.paid_at < ? ${filter.where}`;
    const [moneyRow] = await this.dataSource.query<
      Array<Record<string, unknown>>
    >(
      `SELECT COALESCE(SUM(IF(p.status = 'SUCCESS', p.amount - b.deposit_amount, 0)), 0) AS collected,
              COALESCE(SUM(IF(p.status = 'REFUNDED', p.amount - b.deposit_amount, 0)), 0) AS refunded,
              COALESCE(SUM(IF(p.status = 'SUCCESS', b.deposit_amount, 0)), 0) AS deposits,
              SUM(p.status = 'SUCCESS') AS paymentCount
         ${paymentScope}`,
      [range.startAt, range.endAt, ...filter.params],
    );

    const bookingScope = `FROM bookings b
         JOIN rooms r ON r.id = b.room_id
         JOIN floors f ON f.id = r.floor_id
         JOIN buildings bd ON bd.id = f.building_id`;
    const statusRows = await this.dataSource.query<
      Array<{ status: string; count: string | number }>
    >(
      `SELECT b.status, COUNT(*) AS count ${bookingScope}
        WHERE b.created_at >= ? AND b.created_at < ? ${filter.where}
        GROUP BY b.status`,
      [range.startAt, range.endAt, ...filter.params],
    );
    const bookingsByStatus: Record<string, number> = {
      HOLD: 0,
      PENDING_PAYMENT: 0,
      ACTIVE: 0,
      EXPIRED: 0,
      CANCELLED: 0,
    };
    for (const row of statusRows)
      bookingsByStatus[row.status] = Number(row.count);

    const [nowRow] = await this.dataSource.query<
      Array<Record<string, unknown>>
    >(
      `SELECT COUNT(*) AS activeBookings, COUNT(DISTINCT b.user_id) AS tenants ${bookingScope}
        WHERE b.status = 'ACTIVE' AND b.start_at <= ? AND b.end_at > ? ${filter.where}`,
      [now, now, ...filter.params],
    );
    const [refundRow] = await this.dataSource.query<
      Array<{ count: string | number }>
    >(
      `SELECT COUNT(*) AS count
         FROM payments p
         JOIN bookings b ON b.id = p.booking_id
         JOIN rooms r ON r.id = b.room_id
         JOIN floors f ON f.id = r.floor_id
         JOIN buildings bd ON bd.id = f.building_id
        WHERE p.status = 'SUCCESS'
          AND (b.status = 'CANCELLED' OR p.raw_payload LIKE '%"refundRequired":true%') ${filter.where}`,
      filter.params,
    );

    return {
      ...base,
      seats: {
        total: totalSeats,
        occupiedNow,
        occupancyRateNow: ratio(occupiedNow, totalSeats),
        occupancyRateInRange: ratio(sold, totalSeats * rangeSeconds),
      },
      revenue: {
        collected: Number(moneyRow.collected),
        refunded: Number(moneyRow.refunded),
        deposits: Number(moneyRow.deposits ?? 0),
        paymentCount: Number(moneyRow.paymentCount ?? 0),
      },
      bookingsByStatus,
      activeBookingsNow: Number(nowRow.activeBookings),
      tenantsNow: Number(nowRow.tenants),
      pendingRefunds: Number(refundRow.count),
    };
  }

  /** Doanh thu theo ngày hoặc tháng (giờ Việt Nam), đủ mọi kỳ trong khoảng (kỳ không có tiền = 0). */
  async revenue(
    viewer: User,
    query: RevenueQuery,
    now = new Date(),
  ): Promise<{
    from: string;
    to: string;
    groupBy: 'day' | 'month';
    total: number;
    points: RevenuePoint[];
  }> {
    const scope = await this.scope(viewer, query.buildingId);
    const defaultFrom =
      query.groupBy === 'month'
        ? `${vnToday(now).slice(0, 4)}-01-01`
        : undefined;
    const range = resolveRange(query.from ?? defaultFrom, query.to, now);
    const format = query.groupBy === 'month' ? '%Y-%m' : '%Y-%m-%d';

    let rows: Array<{
      period: string;
      collected: string | number;
      paymentCount: string | number;
    }> = [];
    if (scope.ids?.length !== 0) {
      const filter = scope.sql('bd');
      rows = await this.dataSource.query(
        `SELECT DATE_FORMAT(DATE_ADD(p.paid_at, INTERVAL 7 HOUR), '${format}') AS period,
                SUM(p.amount - b.deposit_amount) AS collected, COUNT(*) AS paymentCount
           FROM payments p
           JOIN bookings b ON b.id = p.booking_id
           JOIN rooms r ON r.id = b.room_id
           JOIN floors f ON f.id = r.floor_id
           JOIN buildings bd ON bd.id = f.building_id
          WHERE p.status = 'SUCCESS' AND p.paid_at >= ? AND p.paid_at < ? ${filter.where}
          GROUP BY period
          ORDER BY period`,
        [range.startAt, range.endAt, ...filter.params],
      );
    }
    const byPeriod = new Map(rows.map((row) => [row.period, row]));
    const points = periodsBetween(range.from, range.to, query.groupBy).map(
      (period) => {
        const row = byPeriod.get(period);
        return {
          period,
          collected: Number(row?.collected ?? 0),
          paymentCount: Number(row?.paymentCount ?? 0),
        };
      },
    );
    return {
      from: range.from,
      to: range.to,
      groupBy: query.groupBy,
      total: points.reduce((sum, p) => sum + p.collected, 0),
      points,
    };
  }

  /** Booking ACTIVE sắp hết hạn, kèm cho biết đã có lần gia hạn đang mở chưa. */
  async expiring(viewer: User, query: ExpiringQuery, now = new Date()) {
    const scope = await this.scope(viewer, query.buildingId);
    if (scope.ids?.length === 0) return { days: query.days, items: [] };
    const filter = scope.sql('bd');
    const until = new Date(now.getTime() + query.days * 86_400_000);
    const rows: Array<Record<string, unknown>> = await this.dataSource.query(
      `SELECT b.id, b.end_at AS endAt, b.booking_type AS bookingType, b.total_amount AS totalAmount,
              u.id AS userId, u.email, u.full_name AS fullName, u.phone,
              bd.id AS buildingId, bd.name AS buildingName, r.id AS roomId, r.name AS roomName,
              s.code AS seatCode,
              (SELECT n.id FROM bookings n
                WHERE n.renewed_from_id = b.id
                  AND (n.status = 'ACTIVE' OR (n.status IN ('HOLD', 'PENDING_PAYMENT') AND n.hold_expires_at > ?))
                ORDER BY n.id DESC LIMIT 1) AS renewalId,
              b.reminder_sent_at AS reminderSentAt
         FROM bookings b
         JOIN users u ON u.id = b.user_id
         JOIN rooms r ON r.id = b.room_id
         JOIN floors f ON f.id = r.floor_id
         JOIN buildings bd ON bd.id = f.building_id
         LEFT JOIN seats s ON s.id = b.seat_id
        WHERE b.status = 'ACTIVE' AND b.period_unit <> 'HOUR' AND b.end_at > ? AND b.end_at <= ? ${filter.where}
        ORDER BY b.end_at ASC, b.id ASC
        LIMIT 200`,
      [now, now, until, ...filter.params],
    );
    return {
      days: query.days,
      items: rows.map((row) => ({
        bookingId: Number(row.id),
        endAt: row.endAt as Date,
        bookingType: row.bookingType as string,
        totalAmount: Number(row.totalAmount),
        user: {
          id: Number(row.userId),
          email: row.email as string,
          fullName: row.fullName as string,
          phone: (row.phone as string | null) ?? null,
        },
        building: {
          id: Number(row.buildingId),
          name: row.buildingName as string,
        },
        room: { id: Number(row.roomId), name: row.roomName as string },
        seatCode: (row.seatCode as string | null) ?? null,
        /** Id booking gia hạn nếu khách đã gia hạn (đang chờ thanh toán hoặc đã thanh toán). */
        renewalBookingId: row.renewalId === null ? null : Number(row.renewalId),
        reminderSent: row.reminderSentAt !== null,
      })),
    };
  }

  /**
   * Các tòa người xem được thống kê. ids = null: không giới hạn (Admin, không chọn tòa).
   * Manager chọn tòa không phải của mình: 403.
   */
  private async scope(
    viewer: User,
    buildingId: number | undefined,
  ): Promise<Scope> {
    let ids: number[] | null;
    if (buildingId) {
      await this.buildings.requireManageable(viewer, buildingId);
      ids = [buildingId];
    } else if (viewer.role === UserRole.ADMIN) {
      ids = null;
    } else {
      const rows = await this.dataSource.query<Array<{ id: number }>>(
        'SELECT id FROM buildings WHERE manager_id = ? ORDER BY id',
        [viewer.id],
      );
      ids = rows.map((row) => Number(row.id));
    }
    return {
      ids,
      sql: (alias) =>
        ids === null || ids.length === 0
          ? { where: '', params: [] }
          : { where: `AND ${alias}.id IN (?)`, params: [ids] },
    };
  }
}

interface Scope {
  ids: number[] | null;
  sql: (alias: string) => { where: string; params: unknown[] };
}

const EMPTY_SUMMARY = {
  seats: {
    total: 0,
    occupiedNow: 0,
    occupancyRateNow: 0,
    occupancyRateInRange: 0,
  },
  revenue: { collected: 0, refunded: 0, deposits: 0, paymentCount: 0 },
  bookingsByStatus: {
    HOLD: 0,
    PENDING_PAYMENT: 0,
    ACTIVE: 0,
    EXPIRED: 0,
    CANCELLED: 0,
  },
  activeBookingsNow: 0,
  tenantsNow: 0,
  pendingRefunds: 0,
};

/** Khoảng from..to (giờ Việt Nam, tính cả hai ngày) và mốc UTC tương ứng. Mặc định: đầu tháng này đến hôm nay. */
export function resolveRange(
  from: string | undefined,
  to: string | undefined,
  now: Date,
) {
  const today = vnToday(now);
  const end = to ?? today;
  const start = from ?? `${today.slice(0, 8)}01`;
  if (start > end) {
    throw new AppException(
      HttpStatus.BAD_REQUEST,
      'INVALID_RANGE',
      'from phải bằng hoặc trước to',
    );
  }
  const days = daysBetween(start, end) + 1;
  if (days > MAX_RANGE_DAYS) {
    throw new AppException(
      HttpStatus.BAD_REQUEST,
      'RANGE_TOO_LONG',
      `Khoảng thống kê tối đa ${MAX_RANGE_DAYS} ngày`,
    );
  }
  const window = bookingWindow(start, PeriodUnit.DAY, days);
  return { from: start, to: end, startAt: window.startAt, endAt: window.endAt };
}

/** Mọi ngày (YYYY-MM-DD) hoặc tháng (YYYY-MM) từ from đến to. */
export function periodsBetween(
  from: string,
  to: string,
  groupBy: 'day' | 'month',
): string[] {
  const result: string[] = [];
  if (groupBy === 'day') {
    for (
      let d = parseDate(from);
      formatDate(d) <= to;
      d = addPeriods(d, PeriodUnit.DAY, 1)
    ) {
      result.push(formatDate(d));
    }
    return result;
  }
  const last = to.slice(0, 7);
  for (
    let d = { ...parseDate(from), day: 1 };
    formatDate(d).slice(0, 7) <= last;
    d = addPeriods(d, PeriodUnit.MONTH, 1)
  ) {
    result.push(formatDate(d).slice(0, 7));
  }
  return result;
}

function ratio(part: number, whole: number): number {
  return whole > 0 ? Math.round((part / whole) * 10_000) / 10_000 : 0;
}
