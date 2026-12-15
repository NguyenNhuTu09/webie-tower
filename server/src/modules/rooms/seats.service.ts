import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import type { User } from '../users/user.entity.js';
import { mergePrices } from './room-pricing.js';
import type { UpdateSeat } from './rooms.schemas.js';
import {
  RoomsService,
  mapSeatConflict,
  type SeatResponse,
} from './rooms.service.js';
import { Seat } from './seat.entity.js';

@Injectable()
export class SeatsService {
  constructor(
    @InjectRepository(Seat) private readonly seats: Repository<Seat>,
    private readonly rooms: RoomsService,
  ) {}

  /** Đổi mã, trạng thái (bảo trì / ngừng) hoặc giá riêng của một ghế. Vị trí đổi qua PUT /rooms/:id/layout. */
  async update(
    viewer: User,
    id: number,
    changes: UpdateSeat,
  ): Promise<SeatResponse> {
    const seat = await this.seats.findOneBy({ id });
    if (!seat) throw new NotFoundException('Không tìm thấy ghế');
    await this.rooms.requireManageable(viewer, seat.roomId);

    try {
      await this.seats.update(id, {
        ...(changes.code !== undefined && { code: changes.code }),
        ...(changes.status !== undefined && { status: changes.status }),
        ...(changes.kind !== undefined && { kind: changes.kind }),
        ...(changes.planPoint !== undefined && { planPoint: changes.planPoint }),
        ...mergePrices(seat, changes.prices),
        updatedAt: new Date(),
      });
    } catch (error) {
      throw mapSeatConflict(error);
    }

    const rows = await this.rooms.seatRows(seat.roomId);
    const row = rows.find((r) => r.id === id);
    if (!row) throw new NotFoundException('Không tìm thấy ghế');
    return row;
  }
}
