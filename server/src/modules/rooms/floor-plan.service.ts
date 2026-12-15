import { HttpStatus, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { AppException } from '../../common/app-exception.js';
import {
  DEFAULT_FLOOR_PLAN_SIZE,
  type FloorPlan,
  type PlanImage,
} from '../../common/plan.js';
import { BuildingStatsService, type FloorRow } from '../buildings/building-stats.service.js';
import { BuildingsService } from '../buildings/buildings.service.js';
import { Floor } from '../buildings/floor.entity.js';
import type { User } from '../users/user.entity.js';
import type { ImportFloorPlan } from './floor-plan.schemas.js';
import { Room } from './room.entity.js';
import { RoomsService, type RoomResponse, type SeatResponse } from './rooms.service.js';
import { Seat, SeatKind } from './seat.entity.js';

export interface FloorPlanResponse {
  building: { id: number; name: string; facade: PlanImage | null };
  floor: FloorRow;
  rooms: RoomResponse[];
  /** Ghế của mọi phòng trong `rooms`, kèm trạng thái trống tại thời điểm hiện tại. */
  seats: SeatResponse[];
}

export interface FloorPlanImportResult {
  floor: FloorRow;
  rooms: {
    /** Số phòng đã nhận vùng bấm. */
    matched: number;
    /** unit id trong file mà tầng không có phòng nào mang planKey đó. */
    unmatchedKeys: string[];
    /** Phòng của tầng vẫn chưa có vùng bấm sau khi nhập. */
    withoutShape: Array<{ id: number; name: string }>;
  };
  seats: {
    roomId: number | null;
    /** Số ghế đã nhận điểm. */
    matched: number;
    /** Điểm trong file nhiều hơn số ghế của phòng. */
    extraPoints: number;
    /** Ghế của phòng không có điểm tương ứng trong file. */
    withoutPoint: string[];
  };
}

const seatCodeOrder = new Intl.Collator('vi', { numeric: true, sensitivity: 'base' });

/** Sơ đồ ảnh của một tầng: đọc cho trang chọn chỗ, nhập toạ độ từ file Blender. */
@Injectable()
export class FloorPlanService {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(Floor) private readonly floors: Repository<Floor>,
    private readonly buildings: BuildingsService,
    private readonly stats: BuildingStatsService,
    private readonly rooms: RoomsService,
  ) {}

  async get(viewer: User | null, floorId: number): Promise<FloorPlanResponse> {
    const floor = await this.findFloor(floorId);
    const building = await this.buildings.findVisible(viewer, floor.buildingId);
    const rooms = await this.rooms.listForFloor(viewer, floorId);
    const now = new Date();
    const seats = (await Promise.all(rooms.map((room) => this.rooms.seatRows(room.id, now)))).flat();
    return {
      building: { id: building.id, name: building.name, facade: building.facade ?? null },
      floor: await this.floorRow(floor.buildingId, floorId),
      rooms,
      seats,
    };
  }

  /**
   * Nhập file toạ độ: cập nhật ảnh / nhãn của tầng, vùng bấm của các phòng (ghép theo planKey)
   * và điểm của ghế (theo thứ tự mã ghế) trong một transaction. Phần không ghép được trả về trong báo cáo.
   */
  async import(viewer: User, floorId: number, input: ImportFloorPlan): Promise<FloorPlanImportResult> {
    const existing = await this.findFloor(floorId);
    await this.buildings.requireManageable(viewer, existing.buildingId);

    const report = await this.dataSource.transaction(async (manager) => {
      const floorRepo = manager.getRepository(Floor);
      const roomRepo = manager.getRepository(Room);
      const seatRepo = manager.getRepository(Seat);

      const floor = await floorRepo.findOne({ where: { id: floorId }, lock: { mode: 'pessimistic_write' } });
      if (!floor) throw new NotFoundException('Không tìm thấy tầng');

      const plan = nextPlan(floor.plan, input);
      if (plan !== floor.plan) await floorRepo.update(floorId, { plan, updatedAt: new Date() });

      const rooms = await roomRepo.findBy({ floorId });
      const byKey = new Map(rooms.filter((r) => r.planKey).map((r) => [r.planKey!.toLowerCase(), r]));
      const unmatchedKeys: string[] = [];
      let matchedRooms = 0;
      for (const unit of input.units) {
        const room = byKey.get(unit.id.toLowerCase());
        if (!room) {
          unmatchedKeys.push(unit.id);
          continue;
        }
        room.planShape = { points: unit.poly, label: unit.lab ?? null };
        await roomRepo.update(room.id, { planShape: room.planShape, updatedAt: new Date() });
        matchedRooms++;
      }

      const seatReport: FloorPlanImportResult['seats'] = { roomId: null, matched: 0, extraPoints: 0, withoutPoint: [] };
      if (input.seats.length > 0) {
        const target = await this.seatRoom(seatRepo, rooms, input.seatRoom);
        const seats = (await seatRepo.findBy({ roomId: target.id })).sort((a, b) => seatCodeOrder.compare(a.code, b.code));
        seatReport.roomId = target.id;
        for (const [index, seat] of seats.entries()) {
          const point = input.seats[index];
          if (!point) {
            seatReport.withoutPoint.push(seat.code);
            continue;
          }
          const kind = point.kind?.toLowerCase() === 'bar' || point.kind === SeatKind.WINDOW_BAR ? SeatKind.WINDOW_BAR : SeatKind.DESK;
          await seatRepo.update(seat.id, { planPoint: point.pt, kind, updatedAt: new Date() });
          seatReport.matched++;
        }
        seatReport.extraPoints = Math.max(0, input.seats.length - seats.length);
      }

      return {
        rooms: {
          matched: matchedRooms,
          unmatchedKeys,
          withoutShape: rooms.filter((r) => !r.planShape).map((r) => ({ id: r.id, name: r.name })),
        },
        seats: seatReport,
      };
    });

    return { floor: await this.floorRow(existing.buildingId, floorId), ...report };
  }

  private async seatRoom(seatRepo: Repository<Seat>, rooms: Room[], key: string | undefined): Promise<Room> {
    if (key) {
      const room = rooms.find((r) => r.planKey?.toLowerCase() === key.toLowerCase());
      if (!room) {
        throw new AppException(HttpStatus.BAD_REQUEST, 'SEAT_ROOM_NOT_FOUND', `Tầng không có phòng mang mã sơ đồ ${key}`);
      }
      return room;
    }
    const withSeats: Room[] = [];
    for (const room of rooms) if (await seatRepo.existsBy({ roomId: room.id })) withSeats.push(room);
    if (withSeats.length !== 1) {
      throw new AppException(
        HttpStatus.BAD_REQUEST,
        'SEAT_ROOM_REQUIRED',
        withSeats.length === 0
          ? 'Tầng chưa có phòng nào có ghế để nhận toạ độ ghế'
          : 'Tầng có nhiều phòng có ghế; hãy ghi seatRoom là mã sơ đồ của phòng nhận toạ độ ghế',
      );
    }
    return withSeats[0];
  }

  private async findFloor(id: number): Promise<Floor> {
    const floor = await this.floors.findOneBy({ id });
    if (!floor) throw new NotFoundException('Không tìm thấy tầng');
    return floor;
  }

  private async floorRow(buildingId: number, floorId: number): Promise<FloorRow> {
    const row = (await this.stats.floorsOf(buildingId)).find((r) => r.id === floorId);
    if (!row) throw new NotFoundException('Không tìm thấy tầng');
    return row;
  }
}

/** Ảnh và nhãn mới của tầng; trả lại đúng `current` khi file không đổi gì. */
export function nextPlan(current: FloorPlan | null, input: ImportFloorPlan): FloorPlan | null {
  const labels = input.labels?.map((l) => ({ title: l.t, subtitle: l.s?.trim() || null, point: l.pt }));
  if (input.image) {
    return {
      image: input.image,
      width: input.width ?? current?.width ?? DEFAULT_FLOOR_PLAN_SIZE.width,
      height: input.height ?? current?.height ?? DEFAULT_FLOOR_PLAN_SIZE.height,
      labels: labels ?? current?.labels ?? [],
    };
  }
  if (!current) {
    throw new AppException(
      HttpStatus.BAD_REQUEST,
      'PLAN_IMAGE_REQUIRED',
      'Tầng chưa có ảnh sơ đồ; hãy gửi kèm image',
    );
  }
  if (!labels && input.width === undefined && input.height === undefined) return current;
  return {
    ...current,
    width: input.width ?? current.width,
    height: input.height ?? current.height,
    labels: labels ?? current.labels,
  };
}
