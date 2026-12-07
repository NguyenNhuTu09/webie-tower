import { HttpStatus, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AppException } from '../../common/app-exception.js';
import { isUniqueViolation } from '../../common/db-errors.js';
import { Room } from '../rooms/room.entity.js';
import type { User } from '../users/user.entity.js';
import { BuildingStatsService, type FloorRow } from './building-stats.service.js';
import type { CreateFloor, UpdateFloor } from './buildings.schemas.js';
import { BuildingsService } from './buildings.service.js';
import { Floor } from './floor.entity.js';

@Injectable()
export class FloorsService {
  constructor(
    @InjectRepository(Floor) private readonly floors: Repository<Floor>,
    @InjectRepository(Room) private readonly rooms: Repository<Room>,
    private readonly buildings: BuildingsService,
    private readonly stats: BuildingStatsService,
  ) {}

  async listForBuilding(viewer: User | null, buildingId: number): Promise<FloorRow[]> {
    await this.buildings.findVisible(viewer, buildingId);
    return this.stats.floorsOf(buildingId);
  }

  async create(viewer: User, buildingId: number, input: CreateFloor): Promise<FloorRow> {
    await this.buildings.requireManageable(viewer, buildingId);
    try {
      const saved = await this.floors.save(this.floors.create({ buildingId, ...input }));
      return this.getRow(saved.buildingId, saved.id);
    } catch (error) {
      throw mapFloorNumberConflict(error);
    }
  }

  async update(viewer: User, id: number, changes: UpdateFloor): Promise<FloorRow> {
    const floor = await this.findOrFail(id);
    await this.buildings.requireManageable(viewer, floor.buildingId);
    try {
      await this.floors.update(id, { ...changes, updatedAt: new Date() });
    } catch (error) {
      throw mapFloorNumberConflict(error);
    }
    return this.getRow(floor.buildingId, id);
  }

  /** Chỉ xóa được tầng chưa có phòng. */
  async remove(viewer: User, id: number): Promise<void> {
    const floor = await this.findOrFail(id);
    await this.buildings.requireManageable(viewer, floor.buildingId);
    if (await this.rooms.existsBy({ floorId: id })) {
      throw new AppException(
        HttpStatus.CONFLICT,
        'FLOOR_NOT_EMPTY',
        'Tầng còn phòng nên không xóa được; hãy xóa hoặc chuyển các phòng trước',
      );
    }
    await this.floors.delete(id);
  }

  private async findOrFail(id: number): Promise<Floor> {
    const floor = await this.floors.findOneBy({ id });
    if (!floor) throw new NotFoundException('Không tìm thấy tầng');
    return floor;
  }

  private async getRow(buildingId: number, floorId: number): Promise<FloorRow> {
    const rows = await this.stats.floorsOf(buildingId);
    const row = rows.find((r) => r.id === floorId);
    if (!row) throw new NotFoundException('Không tìm thấy tầng');
    return row;
  }
}

function mapFloorNumberConflict(error: unknown): unknown {
  if (isUniqueViolation(error)) {
    return new AppException(
      HttpStatus.CONFLICT,
      'FLOOR_NUMBER_TAKEN',
      'Số tầng này đã có trong tòa nhà',
    );
  }
  return error;
}
