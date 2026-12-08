import { HttpStatus, Injectable, NotFoundException } from '@nestjs/common';
import { DataSource, In, type EntityManager } from 'typeorm';
import { AppException } from '../../common/app-exception.js';
import type { User } from '../users/user.entity.js';
import { mergePrices, NO_PRICES } from './room-pricing.js';
import { Room } from './room.entity.js';
import type { SaveLayout } from './rooms.schemas.js';
import {
  RoomsService,
  mapSeatConflict,
  type RoomDetailResponse,
} from './rooms.service.js';
import { Seat, SeatStatus } from './seat.entity.js';

/** Ô tạm nằm ngoài mọi lưới hợp lệ, dùng khi hoán đổi vị trí / mã giữa các ghế. */
const TEMP_POSITION_BASE = 60_000;

@Injectable()
export class RoomLayoutService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly rooms: RoomsService,
  ) {}

  /**
   * Lưu cả sơ đồ lưới trong một transaction:
   * - ghế có id: sửa mã, vị trí, góc xoay (và trạng thái / giá nếu gửi);
   * - ghế không id: tạo mới;
   * - ghế đang có mà không gửi lên: xóa, trừ ghế đã từng có booking (409 SEAT_HAS_BOOKINGS).
   * Khóa dòng phòng (FOR UPDATE) để không chạy song song với việc tạo booking trong phòng.
   */
  async save(
    viewer: User,
    roomId: number,
    input: SaveLayout,
  ): Promise<RoomDetailResponse> {
    const scope = await this.rooms.requireManageable(viewer, roomId);

    try {
      await this.dataSource.transaction((manager) =>
        this.apply(manager, roomId, input),
      );
    } catch (error) {
      throw mapSeatConflict(error);
    }
    return this.rooms.detail(scope);
  }

  private async apply(
    manager: EntityManager,
    roomId: number,
    input: SaveLayout,
  ): Promise<void> {
    const roomRepo = manager.getRepository(Room);
    const seatRepo = manager.getRepository(Seat);

    const room = await roomRepo.findOne({
      where: { id: roomId },
      lock: { mode: 'pessimistic_write' },
    });
    if (!room) throw new NotFoundException('Không tìm thấy phòng');

    const existing = await seatRepo.findBy({ roomId });
    const existingById = new Map(existing.map((seat) => [seat.id, seat]));

    const foreignIds = input.seats
      .filter((seat) => seat.id !== undefined && !existingById.has(seat.id))
      .map((seat) => seat.id);
    if (foreignIds.length > 0) {
      throw new AppException(
        HttpStatus.BAD_REQUEST,
        'SEAT_NOT_IN_ROOM',
        `Ghế id ${foreignIds.join(', ')} không thuộc phòng này`,
      );
    }

    const keptIds = new Set(
      input.seats.flatMap((seat) => (seat.id === undefined ? [] : [seat.id])),
    );
    const removed = existing.filter((seat) => !keptIds.has(seat.id));
    if (removed.length > 0) {
      const booked: Array<{ seatId: number | string }> = await manager.query(
        'SELECT DISTINCT seat_id AS seatId FROM bookings WHERE seat_id IN (?)',
        [removed.map((seat) => seat.id)],
      );
      if (booked.length > 0) {
        const bookedIds = new Set(booked.map((row) => Number(row.seatId)));
        const codes = removed
          .filter((seat) => bookedIds.has(seat.id))
          .map((seat) => seat.code);
        throw new AppException(
          HttpStatus.CONFLICT,
          'SEAT_HAS_BOOKINGS',
          `Không xóa được ghế đã có booking: ${codes.join(', ')}. Hãy giữ lại và chuyển sang DISABLED`,
        );
      }
      await seatRepo.delete({ id: In(removed.map((seat) => seat.id)) });
    }

    // Bước 1: đưa các ghế giữ lại ra ô và mã tạm, để hoán đổi vị trí / mã không vướng UNIQUE.
    const kept = input.seats.filter((seat) => seat.id !== undefined);
    for (const [index, seat] of kept.entries()) {
      await seatRepo.update(seat.id!, {
        posX: TEMP_POSITION_BASE + index,
        posY: TEMP_POSITION_BASE,
        code: `~tmp-${seat.id}`,
      });
    }

    // Bước 2: gán giá trị cuối cho ghế giữ lại.
    const now = new Date();
    for (const seat of kept) {
      const current = existingById.get(seat.id!)!;
      await seatRepo.update(seat.id!, {
        code: seat.code,
        posX: seat.posX,
        posY: seat.posY,
        rotation: seat.rotation,
        ...(seat.status !== undefined && { status: seat.status }),
        ...mergePrices(current, seat.prices),
        updatedAt: now,
      });
    }

    // Bước 3: tạo ghế mới.
    const defaultPrices = mergePrices(NO_PRICES, input.defaultSeatPrices);
    const created = input.seats
      .filter((seat) => seat.id === undefined)
      .map((seat) =>
        seatRepo.create({
          roomId,
          code: seat.code,
          posX: seat.posX,
          posY: seat.posY,
          rotation: seat.rotation,
          status: seat.status ?? SeatStatus.AVAILABLE,
          ...(seat.prices
            ? mergePrices(NO_PRICES, seat.prices)
            : defaultPrices),
        }),
      );
    if (created.length > 0) await seatRepo.save(created);

    await roomRepo.update(roomId, {
      layout: { rows: input.rows, cols: input.cols },
      updatedAt: now,
    });
  }
}
