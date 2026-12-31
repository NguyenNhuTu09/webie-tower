import {
  ForbiddenException,
  HttpStatus,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DataSource, type EntityManager } from 'typeorm';
import { AppException } from '../../common/app-exception.js';
import { paginate, type Paginated } from '../../common/pagination.js';
import { env } from '../../config/env.js';
import { BuildingStatus } from '../buildings/building.entity.js';
import { BuildingsService } from '../buildings/buildings.service.js';
import { RoomStatus } from '../rooms/room.entity.js';
import { canManageBuilding, RoomsService } from '../rooms/rooms.service.js';
import { SeatStatus } from '../rooms/seat.entity.js';
import { draftInvoice } from '../payments/invoice-draft.js';
import { Invoice } from '../payments/invoice.entity.js';
import { UserRole, type User } from '../users/user.entity.js';
import {
  Booking,
  BookingStatus,
  BookingType,
  PeriodUnit,
} from './booking.entity.js';
import {
  bookingWindow,
  daysBetween,
  formatDate,
  HOURLY_SLOTS,
  hourlyWindow,
  MAX_PERIOD_COUNT,
  periodWindow,
  vnDateOf,
  MAX_DAYS_AHEAD,
  vnToday,
  type BookingWindow,
} from './booking-period.js';
import { depositFor, minHoursFor, rentalTotal, unitPriceFor } from './booking-pricing.js';
import {
  MyBookingsFilter,
  type RenewBooking,
  type StaffBookingsQuery,
  type TenantsQuery,
  type AvailabilityQuery,
  type BookingRequest,
  type HoursQuery,
  type MyBookingsQuery,
} from './bookings.schemas.js';
import { linkedRoomsSql, occupiesSql, occupyingBookingSql } from './occupancy.sql.js';

/** Một người dùng giữ tối đa bấy nhiêu booking chưa thanh toán cùng lúc, để không chiếm chỗ hàng loạt. */
export const MAX_OPEN_HOLDS_PER_USER = 3;

export interface QuoteResponse {
  bookingType: BookingType;
  roomId: number;
  seatId: number | null;
  periodUnit: PeriodUnit;
  periodCount: number;
  startDate: string;
  /** Giờ bắt đầu khi thuê theo giờ, còn lại null. */
  startHour: number | null;
  /** Ngày cuối cùng được dùng (giờ Việt Nam). */
  lastDay: string;
  startAt: Date;
  endAt: Date;
  unitPrice: number;
  totalAmount: number;
  /** Tiền cọc (thuê theo tháng / năm), hoàn lại khi kết thúc hợp đồng; 0 khi không cọc. */
  depositAmount: number;
  /** Số tiền phải trả khi thanh toán: tiền thuê + cọc. */
  payableAmount: number;
  /** Chỗ còn trống trong cả khoảng thời gian tại lúc báo giá (chưa giữ chỗ). */
  available: boolean;
}

export interface AvailabilityResponse {
  roomId: number;
  from: string;
  /** Ngày cuối, tính cả ngày này. */
  to: string;
  startAt: Date;
  endAt: Date;
  /** Thuê được nguyên phòng trong cả khoảng: phòng cho thuê nguyên và không có booking nào chiếm. */
  wholeRoomAvailable: boolean;
  seats: Array<{
    id: number;
    code: string;
    posX: number;
    posY: number;
    status: SeatStatus;
    /** Ghế đang mở bán và trống trong cả khoảng thời gian. */
    available: boolean;
    /**
     * Ghế bị chiếm bởi gì trong khoảng thời gian (không tính trạng thái bảo trì / ngừng của ghế):
     * BOOKED = có booking ACTIVE, HELD = chỉ có booking đang giữ chỗ chưa hết hạn, FREE = không có gì.
     * Booking thuê nguyên phòng chiếm mọi ghế của phòng.
     */
    occupancy: SeatOccupancy;
  }>;
}

export type SeatOccupancy = 'FREE' | 'HELD' | 'BOOKED';

export interface HoursResponse {
  roomId: number;
  seatId: number | null;
  date: string;
  /** Giá một giờ; null khi chỗ này không cho thuê theo giờ. */
  priceHour: number | null;
  slots: Array<{
    /** Giờ bắt đầu khung, 0–23. */
    hour: number;
    startAt: Date;
    endAt: Date;
    /** FREE / HELD / BOOKED như sơ đồ ghế; PAST khi khung đã bắt đầu. */
    state: SeatOccupancy | 'PAST';
    /** Đặt được khung này: chỗ mở bán, có giá theo giờ, chưa qua và đang trống. */
    available: boolean;
  }>;
}

export interface TenantResponse {
  userId: number;
  email: string;
  fullName: string;
  phone: string | null;
  /** Booking đang thuê (ACTIVE) trong tòa. */
  activeBookings: number;
  /** Booking đang giữ chỗ / chờ thanh toán. */
  pendingBookings: number;
  /** Phòng / ghế đang thuê, vd. "Open Space A / A-01". */
  places: string;
  firstStartAt: Date;
  lastEndAt: Date;
}

export interface BookingResponse {
  id: number;
  userId: number;
  user: { id: number; email: string; fullName: string };
  bookingType: BookingType;
  building: { id: number; name: string };
  floor: { id: number; name: string };
  room: { id: number; name: string };
  seat: { id: number; code: string } | null;
  periodUnit: PeriodUnit;
  periodCount: number;
  startAt: Date;
  endAt: Date;
  unitPrice: number;
  totalAmount: number;
  /** Tiền cọc chốt lúc đặt; 0 khi không cọc. */
  depositAmount: number;
  /** Số tiền thanh toán: tiền thuê + cọc. */
  payableAmount: number;
  /** Staff đã hoàn cọc lúc nào; null khi chưa hoàn hoặc không có cọc. */
  depositRefundedAt: Date | null;
  depositRefundNote: string | null;
  status: BookingStatus;
  /** HOLD / PENDING_PAYMENT đã quá hạn giữ chỗ: coi như đã nhả chỗ, kể cả khi job dọn dẹp chưa chạy. */
  holdExpired: boolean;
  holdExpiresAt: Date | null;
  renewedFromId: number | null;
  cancelledAt: Date | null;
  cancelReason: string | null;
  /** Hóa đơn của booking (bản nháp có ngay khi đặt); null với booking cũ chưa từng thanh toán. */
  invoiceId: number | null;
  createdAt: Date;
}

/** Tạo booking gia hạn: kiểm tra booking cũ ngay trong transaction đặt chỗ, sau khi đã khóa phòng. */
interface RenewalOptions {
  renewedFromId: number;
  verify: (manager: EntityManager) => Promise<void>;
}

/** Chỗ cần đặt sau khi đã kiểm tra: phòng, ghế, giá một kỳ, tiền cọc. */
interface ResolvedTarget {
  roomId: number;
  seatId: number | null;
  unitPrice: number;
  depositAmount: number;
}

const OPEN_STATUSES = [BookingStatus.HOLD, BookingStatus.PENDING_PAYMENT];

@Injectable()
export class BookingsService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly rooms: RoomsService,
    private readonly buildings: BuildingsService,
  ) {}

  /** Tính tiền và kiểm tra còn trống, không giữ chỗ. */
  async quote(
    viewer: User | null,
    input: BookingRequest,
    now = new Date(),
  ): Promise<QuoteResponse> {
    await this.rooms.findVisible(viewer, input.roomId);
    const window = this.windowFor(input, now);
    const target = await this.resolveTarget(this.dataSource.manager, input);
    const available = !(await this.hasConflict(
      this.dataSource.manager,
      target,
      window,
      now,
    ));
    return toQuote(input, window, target, available);
  }

  async availability(
    viewer: User | null,
    roomId: number,
    query: AvailabilityQuery,
    now = new Date(),
  ): Promise<AvailabilityResponse> {
    const { room, building } = await this.rooms.findVisible(viewer, roomId);
    const window = query.from
      ? rangeWindow(query.from, query.to!)
      : bookingWindow(query.startDate!, query.periodUnit!, query.periodCount!);
    const from = query.from ?? query.startDate!;
    const params = [window.endAt, window.startAt, now];

    // Một booking ACTIVE chồng lịch thì ghế "đã đặt"; chỉ có booking giữ chỗ còn hạn thì "giữ chỗ".
    const seats: Array<Record<string, unknown>> = await this.dataSource.query(
      `SELECT s.id, s.code, s.pos_x AS posX, s.pos_y AS posY, s.status,
              CASE
                WHEN EXISTS (
                  SELECT 1 FROM bookings ob
                   WHERE ${occupiesSql('ob', 's.room_id', 's.id')}
                     AND ob.start_at < ? AND ob.end_at > ?
                     AND ob.status = 'ACTIVE'
                ) THEN 'BOOKED'
                WHEN EXISTS (
                  SELECT 1 FROM bookings ob
                   WHERE ${occupiesSql('ob', 's.room_id', 's.id')}
                     AND ob.start_at < ? AND ob.end_at > ?
                     AND ${occupyingBookingSql('ob')}
                ) THEN 'HELD'
                ELSE 'FREE'
              END AS occupancy
         FROM seats s
        WHERE s.room_id = ?
        ORDER BY s.pos_y ASC, s.pos_x ASC`,
      [window.endAt, window.startAt, ...params, roomId],
    );
    const [{ busy }] = await this.dataSource.query<
      Array<{ busy: string | number }>
    >(
      `SELECT COUNT(*) AS busy FROM bookings ob
        WHERE ${occupiesSql('ob', '?', null)} AND ob.start_at < ? AND ob.end_at > ? AND ${occupyingBookingSql('ob')}`,
      [roomId, roomId, roomId, ...params],
    );

    const open =
      room.status === RoomStatus.ACTIVE &&
      building.status === BuildingStatus.ACTIVE;
    return {
      roomId,
      from,
      to: window.lastDay,
      startAt: window.startAt,
      endAt: window.endAt,
      wholeRoomAvailable: open && room.isWholeRentable && Number(busy) === 0,
      seats: seats.map((seat) => ({
        id: Number(seat.id),
        code: String(seat.code),
        posX: Number(seat.posX),
        posY: Number(seat.posY),
        status: seat.status as SeatStatus,
        available:
          open &&
          seat.status === SeatStatus.AVAILABLE &&
          seat.occupancy === 'FREE',
        occupancy: seat.occupancy as SeatOccupancy,
      })),
    };
  }

  /**
   * Lịch theo giờ của một ngày cho nguyên phòng (hoặc một ghế): từng khung 1 tiếng trong giờ mở cửa,
   * với trạng thái FREE / HELD / BOOKED / PAST.
   */
  async hours(
    viewer: User | null,
    roomId: number,
    query: HoursQuery,
    now = new Date(),
  ): Promise<HoursResponse> {
    const { room, building } = await this.rooms.findVisible(viewer, roomId);
    const seatId = query.seatId ?? null;
    let priceHour: number | null = null;
    let open = room.status === RoomStatus.ACTIVE && building.status === BuildingStatus.ACTIVE;
    if (seatId === null) {
      open = open && room.isWholeRentable;
      priceHour = room.priceHour ?? null;
    } else {
      const [seat] = await this.dataSource.query<Array<{ roomId: number; status: SeatStatus; priceHour: number | null }>>(
        'SELECT room_id AS roomId, status, price_hour AS priceHour FROM seats WHERE id = ?',
        [seatId],
      );
      if (!seat || Number(seat.roomId) !== roomId) {
        throw new AppException(HttpStatus.BAD_REQUEST, 'SEAT_NOT_IN_ROOM', 'Ghế không thuộc phòng này');
      }
      open = open && seat.status === SeatStatus.AVAILABLE;
      priceHour = seat.priceHour === null ? null : Number(seat.priceHour);
    }

    const day = hourlyWindow(query.date, 0, 24);
    // Booking chiếm chỗ trong ngày: thuê nguyên phòng chiếm mọi ghế; xem nguyên phòng thì mọi booking của phòng đều chiếm.
    // Booking ở hội trường chứa phòng này (hoặc ở phòng con của hội trường này) cũng chiếm chỗ.
    const rows = await this.dataSource.query<Array<{ startAt: Date; endAt: Date; status: BookingStatus }>>(
      `SELECT ob.start_at AS startAt, ob.end_at AS endAt, ob.status
         FROM bookings ob
        WHERE ${occupiesSql('ob', '?', seatId === null ? null : '?')}
          AND ob.start_at < ? AND ob.end_at > ?
          AND ${occupyingBookingSql('ob')}`,
      [roomId, ...(seatId === null ? [] : [seatId]), roomId, roomId, day.endAt, day.startAt, now],
    );

    const slots = HOURLY_SLOTS.map((hour) => {
      const slot = hourlyWindow(query.date, hour, 1);
      const overlapping = rows.filter((b) => b.startAt < slot.endAt && b.endAt > slot.startAt);
      const state: HoursResponse['slots'][number]['state'] =
        slot.startAt <= now
          ? 'PAST'
          : overlapping.some((b) => b.status === BookingStatus.ACTIVE)
            ? 'BOOKED'
            : overlapping.length > 0
              ? 'HELD'
              : 'FREE';
      return {
        hour,
        startAt: slot.startAt,
        endAt: slot.endAt,
        state,
        available: open && priceHour !== null && state === 'FREE',
      };
    });
    return { roomId, seatId, date: query.date, priceHour, slots };
  }

  /**
   * Tạo booking HOLD trong một transaction: khóa dòng phòng (FOR UPDATE) để hai người
   * không cùng lấy một chỗ, kiểm tra lại trạng thái và trùng lịch, tính giá phía server rồi mới ghi.
   * READ COMMITTED để lần đọc sau khi chờ khóa thấy booking người trước vừa ghi.
   */
  async create(
    viewer: User,
    input: BookingRequest,
    now = new Date(),
    renewal?: RenewalOptions,
  ): Promise<BookingResponse> {
    if (viewer.role !== UserRole.USER) {
      throw new ForbiddenException('Chỉ tài khoản User mới đặt chỗ');
    }
    await this.rooms.findVisible(viewer, input.roomId);
    // Gia hạn bắt đầu đúng lúc booking cũ kết thúc, có thể xa hơn giới hạn đặt trước.
    const window = renewal
      ? bookingWindow(input.startDate, input.periodUnit, input.periodCount)
      : this.windowFor(input, now);

    const id = await this.dataSource.transaction(
      'READ COMMITTED',
      async (manager) => {
        // Khóa cả các phòng gộp liên quan (theo thứ tự id) để đặt hội trường và đặt phòng con
        // cùng lúc không lọt qua nhau.
        await manager.query(
          `SELECT id FROM rooms WHERE id = ? OR id IN ${linkedRoomsSql('?')} ORDER BY id FOR UPDATE`,
          [input.roomId, input.roomId, input.roomId],
        );

        const [{ open }] = await manager.query<
          Array<{ open: string | number }>
        >(
          `SELECT COUNT(*) AS open FROM bookings b
          WHERE b.user_id = ? AND b.status IN ('HOLD', 'PENDING_PAYMENT') AND b.hold_expires_at > ?`,
          [viewer.id, now],
        );
        if (Number(open) >= MAX_OPEN_HOLDS_PER_USER) {
          throw new AppException(
            HttpStatus.CONFLICT,
            'TOO_MANY_HOLDS',
            `Bạn đang giữ ${MAX_OPEN_HOLDS_PER_USER} chỗ chưa thanh toán; hãy thanh toán hoặc hủy bớt trước khi đặt thêm`,
          );
        }

        if (renewal) await renewal.verify(manager);

        const target = await this.resolveTarget(manager, input);
        if (await this.hasConflict(manager, target, window, now)) {
          throw input.bookingType === BookingType.SEAT
            ? new AppException(
                HttpStatus.CONFLICT,
                'SEAT_ALREADY_BOOKED',
                'Ghế đã có người đặt trong khoảng thời gian này',
              )
            : new AppException(
                HttpStatus.CONFLICT,
                'ROOM_NOT_AVAILABLE',
                'Phòng đã có booking trong khoảng thời gian này',
              );
        }

        const holdExpiresAt = new Date(
          now.getTime() + env().BOOKING_HOLD_MINUTES * 60_000,
        );
        const repo = manager.getRepository(Booking);
        const saved = await repo.save(
          repo.create({
            userId: viewer.id,
            bookingType: input.bookingType,
            roomId: target.roomId,
            seatId: target.seatId,
            startAt: window.startAt,
            endAt: window.endAt,
            periodUnit: input.periodUnit,
            periodCount: input.periodCount,
            unitPrice: target.unitPrice,
            totalAmount: rentalTotal(input.periodUnit, target.unitPrice, input.periodCount),
            // Gia hạn dùng tiếp tiền cọc của hợp đồng cũ.
            depositAmount: renewal ? 0 : target.depositAmount,
            depositRefundedAt: null,
            depositRefundNote: null,
            status: BookingStatus.HOLD,
            holdExpiresAt,
            renewedFromId: renewal?.renewedFromId ?? null,
            cancelledAt: null,
            cancelReason: null,
          }),
        );
        await manager.getRepository(Invoice).insert(draftInvoice(saved, viewer, now));
        return saved.id;
      },
    );
    return this.getRow(id, now);
  }

  /**
   * Gia hạn: tạo booking HOLD mới cho cùng chỗ, bắt đầu đúng lúc booking cũ kết thúc (renewedFromId = id cũ),
   * rồi thanh toán như booking thường. Giá tính theo giá hiện tại. Mỗi booking chỉ có một lần gia hạn đang mở.
   */
  async renew(
    viewer: User,
    id: number,
    input: RenewBooking,
    now = new Date(),
  ): Promise<BookingResponse> {
    const old = await this.dataSource.getRepository(Booking).findOneBy({ id });
    if (!old || old.userId !== viewer.id) {
      throw new NotFoundException('Không tìm thấy booking');
    }
    if (old.periodUnit === PeriodUnit.HOUR || input.periodUnit === PeriodUnit.HOUR) {
      throw new AppException(
        HttpStatus.BAD_REQUEST,
        'HOURLY_NOT_RENEWABLE',
        'Booking theo giờ không gia hạn; hãy đặt khung giờ mới',
      );
    }
    const periodUnit = input.periodUnit ?? old.periodUnit;
    const periodCount =
      input.periodCount ?? (input.periodUnit ? 1 : old.periodCount);
    if (periodCount > MAX_PERIOD_COUNT[periodUnit]) {
      throw new AppException(
        HttpStatus.BAD_REQUEST,
        'PERIOD_COUNT_TOO_LARGE',
        `Tối đa ${MAX_PERIOD_COUNT[periodUnit]} kỳ cho đơn vị ${periodUnit}`,
      );
    }
    const request: BookingRequest = {
      bookingType: old.bookingType,
      roomId: old.roomId,
      ...(old.seatId !== null && { seatId: old.seatId }),
      startDate: formatDate(vnDateOf(old.endAt)),
      periodUnit,
      periodCount,
    };

    return this.create(viewer, request, now, {
      renewedFromId: id,
      verify: async (manager) => {
        const [current] = await manager.query<Array<{ status: BookingStatus }>>(
          'SELECT status FROM bookings WHERE id = ? FOR UPDATE',
          [id],
        );
        if (current?.status !== BookingStatus.ACTIVE) {
          throw new AppException(
            HttpStatus.CONFLICT,
            'BOOKING_NOT_RENEWABLE',
            'Chỉ gia hạn được booking đang hoạt động (ACTIVE)',
          );
        }
        const [{ open }] = await manager.query<
          Array<{ open: string | number }>
        >(
          `SELECT COUNT(*) AS open FROM bookings n
            WHERE n.renewed_from_id = ?
              AND (n.status = 'ACTIVE' OR (n.status IN ('HOLD', 'PENDING_PAYMENT') AND n.hold_expires_at > ?))`,
          [id, now],
        );
        if (Number(open) > 0) {
          throw new AppException(
            HttpStatus.CONFLICT,
            'ALREADY_RENEWED',
            'Booking này đã có một lần gia hạn đang chờ thanh toán hoặc đã thanh toán',
          );
        }
      },
    });
  }

  /** Danh sách booking cho Admin (mọi tòa) và Manager (tòa của mình). */
  async listForStaff(
    viewer: User,
    query: StaffBookingsQuery,
    now = new Date(),
  ): Promise<Paginated<BookingResponse>> {
    const where: string[] = [];
    const params: unknown[] = [];
    if (viewer.role === UserRole.MANAGER) {
      where.push('bd.manager_id = ?');
      params.push(viewer.id);
    } else if (viewer.role !== UserRole.ADMIN) {
      throw new ForbiddenException(
        'Chỉ Admin và Manager xem được danh sách này',
      );
    }
    if (query.buildingId) {
      where.push('bd.id = ?');
      params.push(query.buildingId);
    }
    if (query.roomId) {
      where.push('r.id = ?');
      params.push(query.roomId);
    }
    if (query.userId) {
      where.push('b.user_id = ?');
      params.push(query.userId);
    }
    if (query.status) {
      where.push('b.status = ?');
      params.push(query.status);
    }
    if (query.from) {
      // Booking còn dùng sau 00:00 ngày from (giờ Việt Nam).
      where.push('b.end_at > ?');
      params.push(bookingWindow(query.from, PeriodUnit.DAY, 1).startAt);
    }
    if (query.to) {
      // Booking bắt đầu trước hết ngày to.
      where.push('b.start_at < ?');
      params.push(bookingWindow(query.to, PeriodUnit.DAY, 1).endAt);
    }
    if (query.q) {
      where.push('(u.email LIKE ? OR u.full_name LIKE ?)');
      const like = `%${query.q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
      params.push(like, like);
    }
    const whereSql = where.length > 0 ? where.join(' AND ') : '1 = 1';
    const [{ total }] = await this.dataSource.query<
      Array<{ total: string | number }>
    >(
      `SELECT COUNT(*) AS total
         FROM bookings b
         JOIN users u ON u.id = b.user_id
         JOIN rooms r ON r.id = b.room_id
         JOIN floors f ON f.id = r.floor_id
         JOIN buildings bd ON bd.id = f.building_id
        WHERE ${whereSql}`,
      params,
    );
    const rows = await this.selectRows(
      `${whereSql} ORDER BY b.created_at DESC, b.id DESC LIMIT ? OFFSET ?`,
      [...params, query.limit, (query.page - 1) * query.limit],
      now,
    );
    return paginate(rows, Number(total), query);
  }

  /**
   * Khách đang thuê hoặc đang giữ chỗ trong một tòa (Admin; Manager chỉ tòa của mình):
   * có booking ACTIVE chưa kết thúc, hoặc HOLD / PENDING_PAYMENT chưa hết hạn giữ chỗ.
   */
  async tenantsOf(
    viewer: User,
    buildingId: number,
    query: TenantsQuery,
    now = new Date(),
  ): Promise<Paginated<TenantResponse>> {
    await this.buildings.requireManageable(viewer, buildingId);
    const where = [
      'f.building_id = ?',
      `((b.status = 'ACTIVE' AND b.end_at > ?) OR (b.status IN ('HOLD', 'PENDING_PAYMENT') AND b.hold_expires_at > ?))`,
    ];
    const params: unknown[] = [buildingId, now, now];
    if (query.q) {
      where.push('(u.email LIKE ? OR u.full_name LIKE ? OR u.phone LIKE ?)');
      const like = `%${query.q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
      params.push(like, like, like);
    }
    const from = `FROM bookings b
         JOIN users u ON u.id = b.user_id
         JOIN rooms r ON r.id = b.room_id
         JOIN floors f ON f.id = r.floor_id
         LEFT JOIN seats s ON s.id = b.seat_id
        WHERE ${where.join(' AND ')}`;
    const [{ total }] = await this.dataSource.query<
      Array<{ total: string | number }>
    >(`SELECT COUNT(DISTINCT u.id) AS total ${from}`, params);
    const rows: Array<Record<string, unknown>> = await this.dataSource.query(
      `SELECT u.id, u.email, u.full_name AS fullName, u.phone,
              SUM(b.status = 'ACTIVE') AS activeBookings,
              SUM(b.status <> 'ACTIVE') AS pendingBookings,
              GROUP_CONCAT(DISTINCT COALESCE(CONCAT(r.name, ' / ', s.code), CONCAT(r.name, ' (nguyên phòng)'))
                ORDER BY r.name SEPARATOR ', ') AS places,
              MIN(b.start_at) AS firstStartAt, MAX(b.end_at) AS lastEndAt
         ${from}
        GROUP BY u.id, u.email, u.full_name, u.phone
        ORDER BY u.full_name ASC, u.id ASC
        LIMIT ? OFFSET ?`,
      [...params, query.limit, (query.page - 1) * query.limit],
    );
    return paginate(
      rows.map((row) => ({
        userId: Number(row.id),
        email: String(row.email),
        fullName: String(row.fullName),
        phone: (row.phone as string | null) ?? null,
        activeBookings: Number(row.activeBookings),
        pendingBookings: Number(row.pendingBookings),
        places: (row.places as string | null) ?? '',
        firstStartAt: row.firstStartAt as Date,
        lastEndAt: row.lastEndAt as Date,
      })),
      Number(total),
      query,
    );
  }

  async listMine(
    viewer: User,
    query: MyBookingsQuery,
    now = new Date(),
  ): Promise<Paginated<BookingResponse>> {
    const where = ['b.user_id = ?'];
    const params: unknown[] = [viewer.id];
    const soon = new Date(now.getTime() + 7 * 86_400_000);
    switch (query.filter) {
      case MyBookingsFilter.PENDING:
        where.push(
          `b.status IN ('HOLD', 'PENDING_PAYMENT') AND b.hold_expires_at > ?`,
        );
        params.push(now);
        break;
      case MyBookingsFilter.ACTIVE:
        where.push(`b.status = 'ACTIVE' AND b.end_at > ?`);
        params.push(now);
        break;
      case MyBookingsFilter.EXPIRING:
        // Thuê theo giờ không cần gia hạn nên không tính là "sắp hết hạn".
        where.push(`b.status = 'ACTIVE' AND b.period_unit <> 'HOUR' AND b.end_at > ? AND b.end_at <= ?`);
        params.push(now, soon);
        break;
      case MyBookingsFilter.HISTORY:
        where.push(`(b.status IN ('EXPIRED', 'CANCELLED')
          OR (b.status = 'ACTIVE' AND b.end_at <= ?)
          OR (b.status IN ('HOLD', 'PENDING_PAYMENT') AND (b.hold_expires_at IS NULL OR b.hold_expires_at <= ?)))`);
        params.push(now, now);
        break;
    }
    const whereSql = where.join(' AND ');
    const [{ total }] = await this.dataSource.query<
      Array<{ total: string | number }>
    >(`SELECT COUNT(*) AS total FROM bookings b WHERE ${whereSql}`, params);
    const rows = await this.selectRows(
      `${whereSql} ORDER BY b.created_at DESC, b.id DESC LIMIT ? OFFSET ?`,
      [...params, query.limit, (query.page - 1) * query.limit],
      now,
    );
    return paginate(rows, Number(total), query);
  }

  /** Chủ booking, Admin, Manager của tòa; người khác nhận 404 như không tồn tại. */
  async getVisible(
    viewer: User,
    id: number,
    now = new Date(),
  ): Promise<BookingResponse> {
    const access = await this.loadAccess(this.dataSource.manager, id);
    if (!access || !canSeeBooking(viewer, access))
      throw new NotFoundException('Không tìm thấy booking');
    return this.getRow(id, now);
  }

  /**
   * Chủ booking hủy được khi còn HOLD / PENDING_PAYMENT.
   * Admin hủy mọi booking; Manager hủy booking trong tòa của mình, kể cả booking đã thanh toán
   * (hoàn tiền được ghi nhận riêng ở bước Payments).
   */
  async cancel(
    viewer: User,
    id: number,
    reason: string | undefined,
    now = new Date(),
  ): Promise<BookingResponse> {
    await this.dataSource.transaction('READ COMMITTED', async (manager) => {
      const access = await this.loadAccess(manager, id, true);
      if (!access || !canSeeBooking(viewer, access))
        throw new NotFoundException('Không tìm thấy booking');

      if (
        access.status === BookingStatus.CANCELLED ||
        access.status === BookingStatus.EXPIRED
      ) {
        throw new AppException(
          HttpStatus.CONFLICT,
          'BOOKING_NOT_CANCELLABLE',
          'Booking đã kết thúc hoặc đã bị hủy',
        );
      }
      const isStaff = canManageBuilding(viewer, {
        managerId: access.managerId,
        status: BuildingStatus.ACTIVE,
      });
      if (!isStaff && !OPEN_STATUSES.includes(access.status)) {
        throw new AppException(
          HttpStatus.CONFLICT,
          'BOOKING_NOT_CANCELLABLE',
          'Booking đã thanh toán, vui lòng liên hệ quản lý tòa nhà để hủy',
        );
      }
      await manager.getRepository(Booking).update(id, {
        status: BookingStatus.CANCELLED,
        cancelledAt: now,
        cancelReason: reason ?? null,
        updatedAt: now,
      });
    });
    return this.getRow(id, now);
  }

  /**
   * Staff (Admin, Manager của tòa) ghi nhận đã hoàn cọc: chỉ khi booking có cọc đã thu,
   * hợp đồng đã kết thúc (EXPIRED) hoặc bị hủy, và chưa hoàn.
   */
  async refundDeposit(
    viewer: User,
    id: number,
    note: string | undefined,
    now = new Date(),
  ): Promise<BookingResponse> {
    await this.dataSource.transaction('READ COMMITTED', async (manager) => {
      const access = await this.loadAccess(manager, id, true);
      if (
        !access ||
        !canManageBuilding(viewer, { managerId: access.managerId, status: BuildingStatus.ACTIVE })
      ) {
        throw new NotFoundException('Không tìm thấy booking');
      }
      const booking = await manager.getRepository(Booking).findOneByOrFail({ id });
      if (booking.depositRefundedAt) {
        throw new AppException(HttpStatus.CONFLICT, 'DEPOSIT_ALREADY_REFUNDED', 'Đã ghi nhận hoàn cọc cho booking này');
      }
      const [{ paid }] = await manager.query<Array<{ paid: string | number }>>(
        `SELECT COUNT(*) AS paid FROM payments WHERE booking_id = ? AND status = 'SUCCESS'`,
        [id],
      );
      if (
        Number(booking.depositAmount) === 0 ||
        Number(paid) === 0 ||
        (booking.status !== BookingStatus.EXPIRED && booking.status !== BookingStatus.CANCELLED)
      ) {
        throw new AppException(
          HttpStatus.CONFLICT,
          'DEPOSIT_NOT_REFUNDABLE',
          'Chỉ hoàn cọc được cho booking có cọc đã thanh toán, khi hợp đồng đã kết thúc hoặc bị hủy',
        );
      }
      await manager.getRepository(Booking).update(id, {
        depositRefundedAt: now,
        depositRefundNote: note ?? null,
        updatedAt: now,
      });
    });
    return this.getRow(id, now);
  }

  private windowFor(input: BookingRequest, now: Date): BookingWindow {
    const today = vnToday(now);
    if (input.startDate < today) {
      throw new AppException(
        HttpStatus.BAD_REQUEST,
        'START_DATE_IN_PAST',
        'Ngày bắt đầu không được trước hôm nay',
      );
    }
    if (daysBetween(today, input.startDate) > MAX_DAYS_AHEAD) {
      throw new AppException(
        HttpStatus.BAD_REQUEST,
        'START_DATE_TOO_FAR',
        `Chỉ đặt trước tối đa ${MAX_DAYS_AHEAD} ngày`,
      );
    }
    const window = periodWindow(input);
    if (input.periodUnit === PeriodUnit.HOUR && window.startAt <= now) {
      throw new AppException(
        HttpStatus.BAD_REQUEST,
        'START_TIME_IN_PAST',
        'Khung giờ này đã bắt đầu, hãy chọn giờ sau',
      );
    }
    return window;
  }

  /** Kiểm tra phòng / ghế còn mở bán và lấy giá một kỳ từ database (giá client gửi không được dùng). */
  private async resolveTarget(
    manager: EntityManager,
    input: BookingRequest,
  ): Promise<ResolvedTarget> {
    const [room] = await manager.query<Array<Record<string, unknown>>>(
      `SELECT r.id, r.status, r.type, r.is_whole_rentable AS isWholeRentable, r.deposit_months AS depositMonths, b.status AS buildingStatus,
              r.price_hour AS priceHour, r.price_day AS priceDay, r.price_week AS priceWeek, r.price_month AS priceMonth, r.price_year AS priceYear
         FROM rooms r JOIN floors f ON f.id = r.floor_id JOIN buildings b ON b.id = f.building_id
        WHERE r.id = ?`,
      [input.roomId],
    );
    if (!room) throw new NotFoundException('Không tìm thấy phòng');
    if (
      room.status !== RoomStatus.ACTIVE ||
      room.buildingStatus !== BuildingStatus.ACTIVE
    ) {
      throw new AppException(
        HttpStatus.CONFLICT,
        'ROOM_NOT_BOOKABLE',
        'Phòng đang không nhận đặt chỗ',
      );
    }

    const minHours = minHoursFor(String(room.type));
    if (input.periodUnit === PeriodUnit.HOUR && input.periodCount < minHours) {
      throw new AppException(
        HttpStatus.BAD_REQUEST,
        'BELOW_MIN_HOURS',
        `Phòng này đặt tối thiểu ${minHours} giờ`,
      );
    }

    let prices: Record<string, unknown> = room;
    let seatId: number | null = null;
    if (input.bookingType === BookingType.ROOM) {
      if (Number(room.isWholeRentable) !== 1) {
        throw new AppException(
          HttpStatus.BAD_REQUEST,
          'ROOM_NOT_WHOLE_RENTABLE',
          'Phòng này không cho thuê nguyên phòng',
        );
      }
    } else {
      const [seat] = await manager.query<Array<Record<string, unknown>>>(
        `SELECT s.id, s.room_id AS roomId, s.status,
                s.price_hour AS priceHour, s.price_day AS priceDay, s.price_week AS priceWeek, s.price_month AS priceMonth, s.price_year AS priceYear
           FROM seats s WHERE s.id = ?`,
        [input.seatId],
      );
      if (!seat || Number(seat.roomId) !== input.roomId) {
        throw new AppException(
          HttpStatus.BAD_REQUEST,
          'SEAT_NOT_IN_ROOM',
          'Ghế không thuộc phòng này',
        );
      }
      if (seat.status !== SeatStatus.AVAILABLE) {
        throw new AppException(
          HttpStatus.CONFLICT,
          'SEAT_NOT_BOOKABLE',
          'Ghế đang bảo trì hoặc ngừng sử dụng',
        );
      }
      prices = seat;
      seatId = Number(seat.id);
    }

    const priceColumns = readPrices(prices);
    const unitPrice = unitPriceFor(priceColumns, input.periodUnit);
    if (unitPrice === null) {
      throw new AppException(
        HttpStatus.BAD_REQUEST,
        'PRICE_NOT_AVAILABLE',
        `Chỗ này không cho thuê theo ${PERIOD_LABEL[input.periodUnit]}`,
      );
    }
    return {
      roomId: input.roomId,
      seatId,
      unitPrice,
      // Phòng có số tháng cọc riêng (vd. văn phòng trọn tầng cọc 2 tháng) thì dùng số đó, còn lại theo DEPOSIT_MONTHS.
      depositAmount: depositFor(
        priceColumns,
        input.periodUnit,
        unitPrice,
        room.depositMonths === null || room.depositMonths === undefined ? env().DEPOSIT_MONTHS : Number(room.depositMonths),
      ),
    };
  }

  /**
   * Có booking đang chiếm chỗ trùng khoảng thời gian: cùng ghế, một trong hai là thuê nguyên phòng,
   * hoặc booking ở phòng gộp liên quan (hội trường chứa phòng này, hay phòng con của hội trường này).
   */
  async hasConflict(
    manager: EntityManager,
    target: Pick<ResolvedTarget, 'roomId' | 'seatId'>,
    window: Pick<BookingWindow, 'startAt' | 'endAt'>,
    now: Date,
    excludeBookingId?: number,
  ): Promise<boolean> {
    const params: unknown[] = [target.roomId];
    if (target.seatId !== null) params.push(target.seatId);
    params.push(target.roomId, target.roomId, window.endAt, window.startAt, now);
    const excludeClause =
      excludeBookingId === undefined ? '' : 'AND ob.id <> ?';
    if (excludeBookingId !== undefined) params.push(excludeBookingId);
    const [{ count }] = await manager.query<Array<{ count: string | number }>>(
      `SELECT COUNT(*) AS count FROM bookings ob
        WHERE ${occupiesSql('ob', '?', target.seatId === null ? null : '?')}
          AND ob.start_at < ? AND ob.end_at > ?
          AND ${occupyingBookingSql('ob')} ${excludeClause}`,
      params,
    );
    return Number(count) > 0;
  }

  /** Booking người xem được thấy (chủ, Admin, Manager của tòa), không thì 404. */
  async requireVisible(
    viewer: User,
    id: number,
    manager: EntityManager = this.dataSource.manager,
    lock = false,
  ): Promise<BookingAccess> {
    const access = await this.loadAccess(manager, id, lock);
    if (!access || !canSeeBooking(viewer, access)) {
      throw new NotFoundException('Không tìm thấy booking');
    }
    return access;
  }

  private async loadAccess(
    manager: EntityManager,
    id: number,
    lock = false,
  ): Promise<BookingAccess | null> {
    const [row] = await manager.query<Array<Record<string, unknown>>>(
      `SELECT bk.id, bk.room_id AS roomId, bk.user_id AS userId, bk.status, bd.manager_id AS managerId
         FROM bookings bk
         JOIN rooms r ON r.id = bk.room_id
         JOIN floors f ON f.id = r.floor_id
         JOIN buildings bd ON bd.id = f.building_id
        WHERE bk.id = ?${lock ? ' FOR UPDATE' : ''}`,
      [id],
    );
    if (!row) return null;
    return {
      id: Number(row.id),
      roomId: Number(row.roomId),
      userId: Number(row.userId),
      status: row.status as BookingStatus,
      managerId: row.managerId === null ? null : Number(row.managerId),
    };
  }

  async getRow(id: number, now = new Date()): Promise<BookingResponse> {
    const [row] = await this.selectRows('b.id = ?', [id], now);
    if (!row) throw new NotFoundException('Không tìm thấy booking');
    return row;
  }

  private async selectRows(
    whereAndTail: string,
    params: unknown[],
    now: Date,
  ): Promise<BookingResponse[]> {
    const rows: Array<Record<string, unknown>> = await this.dataSource.query(
      `SELECT b.id, b.user_id AS userId, u.email AS userEmail, u.full_name AS userFullName, b.booking_type AS bookingType,
              bd.id AS buildingId, bd.name AS buildingName, f.id AS floorId, f.name AS floorName,
              r.id AS roomId, r.name AS roomName, s.id AS seatId, s.code AS seatCode,
              b.period_unit AS periodUnit, b.period_count AS periodCount,
              b.start_at AS startAt, b.end_at AS endAt, b.unit_price AS unitPrice, b.total_amount AS totalAmount,
              b.deposit_amount AS depositAmount, b.deposit_refunded_at AS depositRefundedAt, b.deposit_refund_note AS depositRefundNote,
              b.status, b.hold_expires_at AS holdExpiresAt, b.renewed_from_id AS renewedFromId,
              b.cancelled_at AS cancelledAt, b.cancel_reason AS cancelReason, b.created_at AS createdAt, inv.id AS invoiceId
         FROM bookings b
         JOIN rooms r ON r.id = b.room_id
         JOIN floors f ON f.id = r.floor_id
         JOIN buildings bd ON bd.id = f.building_id
         LEFT JOIN seats s ON s.id = b.seat_id
         LEFT JOIN invoices inv ON inv.booking_id = b.id
         JOIN users u ON u.id = b.user_id
        WHERE ${whereAndTail}`,
      params,
    );
    return rows.map((row) => toBookingResponse(row, now));
  }
}

export interface BookingAccess {
  id: number;
  roomId: number;
  userId: number;
  status: BookingStatus;
  managerId: number | null;
}

export function canSeeBooking(viewer: User, access: BookingAccess): boolean {
  if (access.userId === viewer.id) return true;
  if (viewer.role === UserRole.ADMIN) return true;
  return viewer.role === UserRole.MANAGER && access.managerId === viewer.id;
}

const PERIOD_LABEL: Record<PeriodUnit, string> = {
  [PeriodUnit.HOUR]: 'giờ',
  [PeriodUnit.DAY]: 'ngày',
  [PeriodUnit.WEEK]: 'tuần',
  [PeriodUnit.MONTH]: 'tháng',
  [PeriodUnit.YEAR]: 'năm',
};

function rangeWindow(from: string, to: string): BookingWindow {
  // from..to tính cả hai ngày = từ 00:00 ngày from đến 00:00 ngày sau to.
  return bookingWindow(from, PeriodUnit.DAY, daysBetween(from, to) + 1);
}

function readPrices(row: Record<string, unknown>) {
  const read = (value: unknown) =>
    value === null || value === undefined ? null : Number(value);
  return {
    priceHour: read(row.priceHour),
    priceDay: read(row.priceDay),
    priceWeek: read(row.priceWeek),
    priceMonth: read(row.priceMonth),
    priceYear: read(row.priceYear),
  };
}

function toQuote(
  input: BookingRequest,
  window: BookingWindow,
  target: ResolvedTarget,
  available: boolean,
): QuoteResponse {
  return {
    bookingType: input.bookingType,
    roomId: target.roomId,
    seatId: target.seatId,
    periodUnit: input.periodUnit,
    periodCount: input.periodCount,
    startDate: input.startDate,
    startHour: input.periodUnit === PeriodUnit.HOUR ? (input.startHour ?? null) : null,
    lastDay: window.lastDay,
    startAt: window.startAt,
    endAt: window.endAt,
    unitPrice: target.unitPrice,
    totalAmount: rentalTotal(input.periodUnit, target.unitPrice, input.periodCount),
    depositAmount: target.depositAmount,
    payableAmount: rentalTotal(input.periodUnit, target.unitPrice, input.periodCount) + target.depositAmount,
    available,
  };
}

function toBookingResponse(
  row: Record<string, unknown>,
  now: Date,
): BookingResponse {
  const status = row.status as BookingStatus;
  const holdExpiresAt = (row.holdExpiresAt as Date | null) ?? null;
  return {
    id: Number(row.id),
    userId: Number(row.userId),
    user: {
      id: Number(row.userId),
      email: String(row.userEmail),
      fullName: String(row.userFullName),
    },
    bookingType: row.bookingType as BookingType,
    building: { id: Number(row.buildingId), name: String(row.buildingName) },
    floor: { id: Number(row.floorId), name: String(row.floorName) },
    room: { id: Number(row.roomId), name: String(row.roomName) },
    seat:
      row.seatId === null
        ? null
        : { id: Number(row.seatId), code: String(row.seatCode) },
    periodUnit: row.periodUnit as PeriodUnit,
    periodCount: Number(row.periodCount),
    startAt: row.startAt as Date,
    endAt: row.endAt as Date,
    unitPrice: Number(row.unitPrice),
    totalAmount: Number(row.totalAmount),
    depositAmount: Number(row.depositAmount ?? 0),
    payableAmount: Number(row.totalAmount) + Number(row.depositAmount ?? 0),
    depositRefundedAt: (row.depositRefundedAt as Date | null) ?? null,
    depositRefundNote: (row.depositRefundNote as string | null) ?? null,
    status,
    holdExpired:
      OPEN_STATUSES.includes(status) &&
      (holdExpiresAt === null || holdExpiresAt.getTime() <= now.getTime()),
    holdExpiresAt,
    renewedFromId:
      row.renewedFromId === null ? null : Number(row.renewedFromId),
    cancelledAt: (row.cancelledAt as Date | null) ?? null,
    cancelReason: (row.cancelReason as string | null) ?? null,
    invoiceId: row.invoiceId === null ? null : Number(row.invoiceId),
    createdAt: row.createdAt as Date,
  };
}
