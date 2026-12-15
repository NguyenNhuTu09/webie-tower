import { HttpStatus, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { AppException } from '../../common/app-exception.js';
import { parseJsonColumn, type PlanImage, type PlanPoint, type PlanShape } from '../../common/plan.js';
import { isUniqueViolation } from '../../common/db-errors.js';
import {
  roomFreeNowSql,
  seatFreeNowParams,
  seatFreeNowSql,
} from '../bookings/occupancy.sql.js';
import { Building } from '../buildings/building.entity.js';
import { BuildingsService } from '../buildings/buildings.service.js';
import { Floor } from '../buildings/floor.entity.js';
import { UserRole, type User } from '../users/user.entity.js';
import {
  hasAnyPrice,
  mergePrices,
  NO_PRICES,
  toPrices,
  type PriceColumns,
  type Prices,
} from './room-pricing.js';
import { Room, RoomStatus, RoomType, type RoomLayout } from './room.entity.js';
import { parseIdList, setCombines } from './room-combines.js';
import type { CreateRoom, UpdateRoom } from './rooms.schemas.js';
import { Seat, SeatKind, SeatStatus } from './seat.entity.js';

export interface RoomResponse {
  id: number;
  floorId: number;
  buildingId: number;
  name: string;
  capacity: number;
  type: RoomType;
  /** Mã phòng trong file toạ độ Blender. */
  planKey: string | null;
  /** Vùng bấm trên ảnh tầng; null khi chưa có. */
  planShape: PlanShape | null;
  /** Ảnh tầng riêng khi hiển thị bố trí của phòng này (hội trường gộp); null = dùng ảnh tầng. */
  planImage: PlanImage | null;
  /** id phòng con mà phòng này gộp lại (hội trường); [] khi không phải phòng gộp. */
  combines: number[];
  /** id các phòng gộp (hội trường) chứa phòng này. */
  combinedIn: number[];
  status: RoomStatus;
  isWholeRentable: boolean;
  /** Giá thuê nguyên phòng. */
  prices: Prices;
  layout: RoomLayout | null;
  seatCount: number;
  /** Số ghế còn trống tại thời điểm hiện tại. */
  availableSeatCount: number;
  /** Phòng đang hoạt động và lúc này không có booking nào chiếm (kể cả ghế lẻ và phòng gộp liên quan). */
  isFreeNow: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface SeatResponse {
  id: number;
  roomId: number;
  code: string;
  posX: number;
  posY: number;
  rotation: number;
  kind: SeatKind;
  /** Vị trí trên ảnh tầng; null khi chưa có. */
  planPoint: PlanPoint | null;
  status: SeatStatus;
  prices: Prices;
  /** Ghế đang mở bán và không có booking nào chiếm tại thời điểm hiện tại. */
  isFreeNow: boolean;
}

export interface RoomDetailResponse extends RoomResponse {
  floor: { id: number; floorNumber: number; name: string };
  building: { id: number; name: string };
  seats: SeatResponse[];
}

/** Phòng cùng tầng và tòa chứa nó, dùng để kiểm tra quyền. */
export interface RoomScope {
  room: Room;
  floor: Floor;
  building: Building;
}

@Injectable()
export class RoomsService {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(Room) private readonly rooms: Repository<Room>,
    @InjectRepository(Floor) private readonly floors: Repository<Floor>,
    private readonly buildings: BuildingsService,
  ) {}

  /** Phòng của một tầng. Phòng CLOSED chỉ Admin và Manager của tòa thấy. */
  async listForFloor(
    viewer: User | null,
    floorId: number,
  ): Promise<RoomResponse[]> {
    const floor = await this.findFloor(floorId);
    const building = await this.buildings.findVisible(viewer, floor.buildingId);
    const includeClosed = canManageBuilding(viewer, building);
    return this.roomRows({ floorId, includeClosed });
  }

  async getDetail(
    viewer: User | null,
    id: number,
  ): Promise<RoomDetailResponse> {
    const scope = await this.findVisible(viewer, id);
    return this.detail(scope);
  }

  async create(
    viewer: User,
    floorId: number,
    input: CreateRoom,
  ): Promise<RoomDetailResponse> {
    const floor = await this.findFloor(floorId);
    await this.buildings.requireManageable(viewer, floor.buildingId);
    const prices = mergePrices(NO_PRICES, input.prices);
    assertWholeRoomPrice(input.isWholeRentable, prices);

    const id = await this.dataSource
      .transaction(async (manager) => {
        const repo = manager.getRepository(Room);
        const saved = await repo.save(
          repo.create({
            floorId,
            name: input.name,
            capacity: input.capacity,
            type: input.type,
            planKey: input.planKey,
            planShape: input.planShape,
            planImage: input.planImage,
            status: input.status,
            isWholeRentable: input.isWholeRentable,
            layout: input.layout,
            ...prices,
          }),
        );
        if (input.combines.length > 0) await setCombines(manager, saved, input.combines);
        return saved.id;
      })
      .catch((error: unknown) => {
        throw mapPlanKeyConflict(error);
      });
    return this.getDetail(viewer, id);
  }

  async update(
    viewer: User,
    id: number,
    changes: UpdateRoom,
  ): Promise<RoomDetailResponse> {
    const { room } = await this.requireManageable(viewer, id);
    const prices = mergePrices(room, changes.prices);
    const isWholeRentable = changes.isWholeRentable ?? room.isWholeRentable;
    assertWholeRoomPrice(isWholeRentable, prices);

    await this.dataSource
      .transaction(async (manager) => {
        await manager.getRepository(Room).update(id, {
          ...(changes.name !== undefined && { name: changes.name }),
          ...(changes.capacity !== undefined && { capacity: changes.capacity }),
          ...(changes.type !== undefined && { type: changes.type }),
          ...(changes.planKey !== undefined && { planKey: changes.planKey }),
          ...(changes.planShape !== undefined && { planShape: changes.planShape }),
          ...(changes.planImage !== undefined && { planImage: changes.planImage }),
          ...(changes.status !== undefined && { status: changes.status }),
          isWholeRentable,
          ...prices,
          updatedAt: new Date(),
        });
        if (changes.combines !== undefined) await setCombines(manager, room, changes.combines);
      })
      .catch((error: unknown) => {
        throw mapPlanKeyConflict(error);
      });
    return this.getDetail(viewer, id);
  }

  /**
   * Chỉ xóa được phòng chưa từng có booking (lịch sử booking cần giữ cho hóa đơn).
   * Phòng đã có booking thì chuyển sang CLOSED. Ghế của phòng bị xóa cùng.
   */
  async remove(viewer: User, id: number): Promise<void> {
    await this.requireManageable(viewer, id);
    await this.dataSource.transaction(async (manager) => {
      const room = await manager
        .getRepository(Room)
        .findOne({ where: { id }, lock: { mode: 'pessimistic_write' } });
      if (!room) throw new NotFoundException('Không tìm thấy phòng');
      const [{ count }] = await manager.query<
        Array<{ count: string | number }>
      >('SELECT COUNT(*) AS count FROM bookings WHERE room_id = ?', [id]);
      if (Number(count) > 0) {
        throw new AppException(
          HttpStatus.CONFLICT,
          'ROOM_HAS_BOOKINGS',
          'Phòng đã có booking nên không xóa được; hãy chuyển trạng thái sang CLOSED',
        );
      }
      await manager.getRepository(Seat).delete({ roomId: id });
      await manager.getRepository(Room).delete(id);
    });
  }

  /** Phòng người xem được thấy; tòa ngừng hoạt động hoặc phòng CLOSED mà không có quyền thì 404. */
  async findVisible(viewer: User | null, id: number): Promise<RoomScope> {
    const scope = await this.findScope(id);
    if (!scope) throw new NotFoundException('Không tìm thấy phòng');
    // findVisible của tòa nhà ném 404 nếu tòa đã ngừng mà người xem không có quyền.
    await this.buildings.findVisible(viewer, scope.building.id);
    if (
      scope.room.status === RoomStatus.CLOSED &&
      !canManageBuilding(viewer, scope.building)
    ) {
      throw new NotFoundException('Không tìm thấy phòng');
    }
    return scope;
  }

  /** Phòng người dùng được sửa (Admin: mọi tòa; Manager: tòa của mình), không thì 403. */
  async requireManageable(viewer: User, id: number): Promise<RoomScope> {
    const scope = await this.findScope(id);
    if (!scope) throw new NotFoundException('Không tìm thấy phòng');
    await this.buildings.requireManageable(viewer, scope.building.id);
    return scope;
  }

  async detail(
    scope: RoomScope,
    now = new Date(),
  ): Promise<RoomDetailResponse> {
    const [row] = await this.roomRows(
      { roomId: scope.room.id, includeClosed: true },
      now,
    );
    if (!row) throw new NotFoundException('Không tìm thấy phòng');
    const seats = await this.seatRows(scope.room.id, now);
    return {
      ...row,
      floor: {
        id: scope.floor.id,
        floorNumber: scope.floor.floorNumber,
        name: scope.floor.name,
      },
      building: { id: scope.building.id, name: scope.building.name },
      seats,
    };
  }

  async seatRows(roomId: number, now = new Date()): Promise<SeatResponse[]> {
    const rows: Array<Record<string, unknown>> = await this.dataSource.query(
      `SELECT s.id, s.room_id AS roomId, s.code, s.pos_x AS posX, s.pos_y AS posY, s.rotation, s.kind,
              s.plan_point AS planPoint, s.status,
              s.price_hour AS priceHour, s.price_day AS priceDay, s.price_week AS priceWeek,
              s.price_month AS priceMonth, s.price_year AS priceYear,
              ${seatFreeNowSql('s', 'r')} AS isFreeNow
         FROM seats s JOIN rooms r ON r.id = s.room_id
        WHERE s.room_id = ?
        ORDER BY s.pos_y ASC, s.pos_x ASC`,
      [...seatFreeNowParams(now), roomId],
    );
    return rows.map((row) => ({
      id: Number(row.id),
      roomId: Number(row.roomId),
      code: String(row.code),
      posX: Number(row.posX),
      posY: Number(row.posY),
      rotation: Number(row.rotation),
      kind: row.kind as SeatKind,
      planPoint: parseJsonColumn<PlanPoint>(row.planPoint),
      status: row.status as SeatStatus,
      prices: toPrices(readPriceColumns(row)),
      isFreeNow: Number(row.isFreeNow) === 1,
    }));
  }

  private async roomRows(
    filter: { floorId?: number; roomId?: number; includeClosed: boolean },
    now = new Date(),
  ): Promise<RoomResponse[]> {
    const where: string[] = [];
    const params: unknown[] = [...seatFreeNowParams(now), ...seatFreeNowParams(now)];
    if (filter.floorId !== undefined) {
      where.push('r.floor_id = ?');
      params.push(filter.floorId);
    }
    if (filter.roomId !== undefined) {
      where.push('r.id = ?');
      params.push(filter.roomId);
    }
    if (!filter.includeClosed) where.push(`r.status <> 'CLOSED'`);

    const rows: Array<Record<string, unknown>> = await this.dataSource.query(
      `SELECT r.id, r.floor_id AS floorId, f.building_id AS buildingId, r.name, r.capacity, r.type,
              r.plan_key AS planKey, r.plan_shape AS planShape, r.plan_image AS planImage, r.status,
              r.is_whole_rentable AS isWholeRentable, r.layout,
              r.price_hour AS priceHour, r.price_day AS priceDay, r.price_week AS priceWeek,
              r.price_month AS priceMonth, r.price_year AS priceYear,
              r.created_at AS createdAt, r.updated_at AS updatedAt,
              (SELECT COUNT(*) FROM seats s WHERE s.room_id = r.id) AS seatCount,
              (SELECT COUNT(*) FROM seats s WHERE s.room_id = r.id AND ${seatFreeNowSql('s', 'r')}) AS availableSeatCount,
              ${roomFreeNowSql('r')} AS isFreeNow,
              (SELECT GROUP_CONCAT(rc.part_room_id ORDER BY rc.part_room_id) FROM room_combines rc WHERE rc.hall_room_id = r.id) AS combines,
              (SELECT GROUP_CONCAT(rc.hall_room_id ORDER BY rc.hall_room_id) FROM room_combines rc WHERE rc.part_room_id = r.id) AS combinedIn
         FROM rooms r JOIN floors f ON f.id = r.floor_id
        WHERE ${where.join(' AND ')}
        ORDER BY r.name ASC, r.id ASC`,
      params,
    );
    return rows.map((row) => ({
      id: Number(row.id),
      floorId: Number(row.floorId),
      buildingId: Number(row.buildingId),
      name: String(row.name),
      capacity: Number(row.capacity),
      type: row.type as RoomType,
      planKey: (row.planKey as string | null) ?? null,
      planShape: parseJsonColumn<PlanShape>(row.planShape),
      planImage: parseJsonColumn<PlanImage>(row.planImage),
      combines: parseIdList(row.combines),
      combinedIn: parseIdList(row.combinedIn),
      status: row.status as RoomStatus,
      isWholeRentable: Number(row.isWholeRentable) === 1,
      prices: toPrices(readPriceColumns(row)),
      layout: parseLayout(row.layout),
      seatCount: Number(row.seatCount),
      availableSeatCount: Number(row.availableSeatCount),
      isFreeNow: Number(row.isFreeNow) === 1,
      createdAt: row.createdAt as Date,
      updatedAt: row.updatedAt as Date,
    }));
  }

  private async findScope(id: number): Promise<RoomScope | null> {
    const room = await this.rooms.findOne({
      where: { id },
      relations: { floor: { building: true } },
    });
    if (!room?.floor?.building) return null;
    return { room, floor: room.floor, building: room.floor.building };
  }

  private async findFloor(id: number): Promise<Floor> {
    const floor = await this.floors.findOneBy({ id });
    if (!floor) throw new NotFoundException('Không tìm thấy tầng');
    return floor;
  }
}

/** Admin, hoặc Manager được giao tòa này. */
export function canManageBuilding(
  viewer: User | null,
  building: Pick<Building, 'managerId' | 'status'>,
): boolean {
  if (!viewer) return false;
  if (viewer.role === UserRole.ADMIN) return true;
  return viewer.role === UserRole.MANAGER && building.managerId === viewer.id;
}

function assertWholeRoomPrice(
  isWholeRentable: boolean,
  prices: PriceColumns,
): void {
  if (isWholeRentable && !hasAnyPrice(prices)) {
    throw new AppException(
      HttpStatus.BAD_REQUEST,
      'ROOM_PRICE_REQUIRED',
      'Phòng cho thuê nguyên phòng cần ít nhất một mức giá (ngày, tuần, tháng hoặc năm)',
    );
  }
}

function readPriceColumns(row: Record<string, unknown>): PriceColumns {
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

function parseLayout(value: unknown): RoomLayout | null {
  if (value === null || value === undefined || value === '') return null;
  try {
    const parsed = (
      typeof value === 'string' ? JSON.parse(value) : value
    ) as RoomLayout;
    return { rows: Number(parsed.rows), cols: Number(parsed.cols) };
  } catch {
    return null;
  }
}

export function mapSeatConflict(error: unknown): unknown {
  if (isUniqueViolation(error)) {
    return new AppException(
      HttpStatus.CONFLICT,
      'SEAT_CODE_TAKEN',
      'Mã ghế hoặc vị trí ghế đã có trong phòng',
    );
  }
  return error;
}

export function mapPlanKeyConflict(error: unknown): unknown {
  if (isUniqueViolation(error)) {
    return new AppException(
      HttpStatus.CONFLICT,
      'PLAN_KEY_TAKEN',
      'Mã sơ đồ này đã có ở một phòng khác trong tầng',
    );
  }
  return error;
}
