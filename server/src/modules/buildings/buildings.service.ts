import { ForbiddenException, HttpStatus, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { AuthorizationService } from '@nestjs/authorization';
import { Brackets, Repository } from 'typeorm';
import { AppException } from '../../common/app-exception.js';
import type { PlanImage } from '../../common/plan.js';
import { paginate, type Paginated } from '../../common/pagination.js';
import { User, UserRole, UserStatus } from '../users/user.entity.js';
import { Building, BuildingStatus } from './building.entity.js';
import { BuildingStatsService, type BuildingCounts, type FloorRow } from './building-stats.service.js';
import { BuildingsPolicy, canViewBuilding, isStaff } from './buildings.policy.js';
import type {
  CreateBuilding,
  ListBuildingsQuery,
  UpdateBuilding,
} from './buildings.schemas.js';
import { Floor } from './floor.entity.js';

export interface BuildingManagerSummary {
  id: number;
  fullName: string;
  email: string;
}

export interface BuildingResponse extends BuildingCounts {
  id: number;
  name: string;
  address: string;
  description: string | null;
  /** Ảnh mặt tiền để chọn tầng; null khi tòa chưa có. */
  facade: PlanImage | null;
  status: BuildingStatus;
  /** Chỉ Admin / Manager thấy; người khác nhận null. */
  manager: BuildingManagerSummary | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface BuildingDetailResponse extends BuildingResponse {
  floors: FloorRow[];
}

const EMPTY_COUNTS: BuildingCounts = { floorCount: 0, seatCount: 0, availableSeatCount: 0 };

@Injectable()
export class BuildingsService {
  constructor(
    @InjectRepository(Building) private readonly buildings: Repository<Building>,
    @InjectRepository(Floor) private readonly floors: Repository<Floor>,
    @InjectRepository(User) private readonly users: Repository<User>,
    private readonly stats: BuildingStatsService,
    private readonly authorization: AuthorizationService,
  ) {}

  async list(viewer: User | null, query: ListBuildingsQuery): Promise<Paginated<BuildingResponse>> {
    const qb = this.buildings
      .createQueryBuilder('building')
      .leftJoinAndSelect('building.manager', 'manager');

    if (query.managedOnly && viewer?.role === UserRole.MANAGER) {
      qb.andWhere('building.managerId = :viewerId', { viewerId: viewer.id });
      if (query.status) qb.andWhere('building.status = :status', { status: query.status });
    } else if (query.managedOnly && viewer?.role === UserRole.ADMIN) {
      if (query.status) qb.andWhere('building.status = :status', { status: query.status });
    } else if (viewer?.role === UserRole.ADMIN && query.status) {
      qb.andWhere('building.status = :status', { status: query.status });
    } else {
      qb.andWhere('building.status = :active', { active: BuildingStatus.ACTIVE });
    }

    if (query.q) {
      const q = `%${escapeLike(query.q)}%`;
      qb.andWhere(
        new Brackets((where) =>
          where.where('building.name LIKE :q', { q }).orWhere('building.address LIKE :q', { q }),
        ),
      );
    }

    const [rows, total] = await qb
      .orderBy('building.name', 'ASC')
      .addOrderBy('building.id', 'ASC')
      .skip((query.page - 1) * query.limit)
      .take(query.limit)
      .getManyAndCount();

    const counts = await this.stats.forBuildings(rows.map((b) => b.id));
    return paginate(
      rows.map((b) => toResponse(b, counts.get(b.id), viewer)),
      total,
      query,
    );
  }

  async getDetail(viewer: User | null, id: number): Promise<BuildingDetailResponse> {
    const building = await this.findVisible(viewer, id);
    const [counts, floors] = await Promise.all([
      this.stats.forBuildings([id]),
      this.stats.floorsOf(id),
    ]);
    return { ...toResponse(building, counts.get(id), viewer), floors };
  }

  async create(viewer: User, input: CreateBuilding): Promise<BuildingDetailResponse> {
    if (input.managerId) await this.assertIsManager(input.managerId);
    const saved = await this.buildings.save(
      this.buildings.create({
        name: input.name,
        address: input.address,
        description: input.description ?? null,
        facade: input.facade ?? null,
        status: input.status,
        managerId: input.managerId ?? null,
      }),
    );
    return this.getDetail(viewer, saved.id);
  }

  async update(viewer: User, id: number, changes: UpdateBuilding): Promise<BuildingDetailResponse> {
    await this.requireManageable(viewer, id);
    if (changes.status && viewer.role !== UserRole.ADMIN) {
      throw new ForbiddenException('Chỉ Admin được đổi trạng thái tòa nhà');
    }
    await this.buildings.update(id, { ...changes, updatedAt: new Date() });
    return this.getDetail(viewer, id);
  }

  async assignManager(viewer: User, id: number, managerId: number | null): Promise<BuildingDetailResponse> {
    if (managerId) await this.assertIsManager(managerId);
    const result = await this.buildings.update(id, { managerId, updatedAt: new Date() });
    if (!result.affected) throw new NotFoundException('Không tìm thấy tòa nhà');
    return this.getDetail(viewer, id);
  }

  /** Chỉ xóa được tòa chưa có tầng nào; tòa đang dùng thì chuyển sang INACTIVE. */
  async remove(id: number): Promise<void> {
    const building = await this.buildings.findOneBy({ id });
    if (!building) throw new NotFoundException('Không tìm thấy tòa nhà');
    if (await this.floors.existsBy({ buildingId: id })) {
      throw new AppException(
        HttpStatus.CONFLICT,
        'BUILDING_NOT_EMPTY',
        'Tòa nhà còn tầng nên không xóa được; hãy chuyển trạng thái sang INACTIVE',
      );
    }
    await this.buildings.delete(id);
  }

  /** Tòa nhà mà người xem được phép thấy; không được thấy thì 404 như không tồn tại. */
  async findVisible(viewer: User | null, id: number): Promise<Building> {
    const building = await this.buildings.findOne({ where: { id }, relations: { manager: true } });
    if (!building || !canViewBuilding(viewer, building)) {
      throw new NotFoundException('Không tìm thấy tòa nhà');
    }
    return building;
  }

  /** Tòa nhà mà người dùng được quyền sửa (Admin: mọi tòa; Manager: tòa của mình), không thì 403. */
  async requireManageable(viewer: User, id: number): Promise<Building> {
    const building = await this.buildings.findOneBy({ id });
    if (!building) throw new NotFoundException('Không tìm thấy tòa nhà');
    await this.authorization.authorize(BuildingsPolicy, 'manage', viewer, building);
    return building;
  }

  private async assertIsManager(userId: number): Promise<void> {
    const user = await this.users.findOneBy({ id: userId });
    if (!user || user.role !== UserRole.MANAGER || user.status !== UserStatus.ACTIVE) {
      throw new AppException(
        HttpStatus.BAD_REQUEST,
        'INVALID_MANAGER',
        'managerId phải là một tài khoản Manager đang hoạt động',
      );
    }
  }
}

function toResponse(
  building: Building,
  counts: BuildingCounts | undefined,
  viewer: User | null,
): BuildingResponse {
  const manager = building.manager;
  return {
    id: building.id,
    name: building.name,
    address: building.address,
    description: building.description,
    facade: building.facade ?? null,
    status: building.status,
    manager:
      isStaff(viewer) && manager
        ? { id: manager.id, fullName: manager.fullName, email: manager.email }
        : null,
    ...(counts ?? EMPTY_COUNTS),
    createdAt: building.createdAt,
    updatedAt: building.updatedAt,
  };
}

function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, (char) => `\\${char}`);
}
