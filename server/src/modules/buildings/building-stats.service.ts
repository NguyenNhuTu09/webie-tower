import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { parseJsonColumn, type FloorPhoto, type FloorPlan, type PlanPoint } from '../../common/plan.js';
import { seatFreeNowParams, seatFreeNowSql } from '../bookings/occupancy.sql.js';

export interface SeatCounts {
  seatCount: number;
  availableSeatCount: number;
}

export interface BuildingCounts extends SeatCounts {
  floorCount: number;
}

export interface FloorRow extends SeatCounts {
  id: number;
  buildingId: number;
  floorNumber: number;
  name: string;
  description: string | null;
  /** false: tầng chỉ để xem, không có chỗ đặt. */
  isBookable: boolean;
  amenities: string[];
  /** Ảnh isometric của tầng; null khi tầng chỉ có sơ đồ lưới. */
  plan: FloorPlan | null;
  /** Vùng của tầng trên ảnh mặt tiền của tòa. */
  facadeShape: PlanPoint[] | null;
  /** Ảnh phối cảnh của tầng (rỗng khi chưa có). */
  photos: FloorPhoto[];
  roomCount: number;
}

/** Đếm tầng / ghế / ghế còn trống tại thời điểm hiện tại, mỗi lần một câu SQL. */
@Injectable()
export class BuildingStatsService {
  constructor(private readonly dataSource: DataSource) {}

  async forBuildings(ids: number[], now = new Date()): Promise<Map<number, BuildingCounts>> {
    const result = new Map<number, BuildingCounts>();
    if (ids.length === 0) return result;

    const rows: Array<Record<string, unknown>> = await this.dataSource.query(
      `SELECT b.id AS id,
        (SELECT COUNT(*) FROM floors f WHERE f.building_id = b.id) AS floorCount,
        (SELECT COUNT(*) FROM seats s
           JOIN rooms r ON r.id = s.room_id
           JOIN floors f ON f.id = r.floor_id
          WHERE f.building_id = b.id) AS seatCount,
        (SELECT COUNT(*) FROM seats s
           JOIN rooms r ON r.id = s.room_id
           JOIN floors f ON f.id = r.floor_id
          WHERE f.building_id = b.id AND ${seatFreeNowSql('s', 'r')}) AS availableSeatCount
       FROM buildings b
       WHERE b.id IN (?)`,
      [...seatFreeNowParams(now), ids],
    );
    for (const row of rows) {
      result.set(Number(row.id), {
        floorCount: Number(row.floorCount),
        seatCount: Number(row.seatCount),
        availableSeatCount: Number(row.availableSeatCount),
      });
    }
    return result;
  }

  async floorsOf(buildingId: number, now = new Date()): Promise<FloorRow[]> {
    const rows: Array<Record<string, unknown>> = await this.dataSource.query(
      `SELECT f.id AS id, f.building_id AS buildingId, f.floor_number AS floorNumber, f.name AS name,
        f.description, f.is_bookable AS isBookable, f.amenities, f.plan, f.facade_shape AS facadeShape, f.photos,
        (SELECT COUNT(*) FROM rooms r WHERE r.floor_id = f.id) AS roomCount,
        (SELECT COUNT(*) FROM seats s JOIN rooms r ON r.id = s.room_id
          WHERE r.floor_id = f.id) AS seatCount,
        (SELECT COUNT(*) FROM seats s JOIN rooms r ON r.id = s.room_id
          WHERE r.floor_id = f.id AND ${seatFreeNowSql('s', 'r')}) AS availableSeatCount
       FROM floors f
       WHERE f.building_id = ?
       ORDER BY f.floor_number ASC`,
      [...seatFreeNowParams(now), buildingId],
    );
    return rows.map((row) => ({
      id: Number(row.id),
      buildingId: Number(row.buildingId),
      floorNumber: Number(row.floorNumber),
      name: String(row.name),
      description: (row.description as string | null) ?? null,
      isBookable: Number(row.isBookable) === 1,
      amenities: parseJsonColumn<string[]>(row.amenities) ?? [],
      plan: parseJsonColumn<FloorPlan>(row.plan),
      facadeShape: parseJsonColumn<PlanPoint[]>(row.facadeShape),
      photos: parseJsonColumn<FloorPhoto[]>(row.photos) ?? [],
      roomCount: Number(row.roomCount),
      seatCount: Number(row.seatCount),
      availableSeatCount: Number(row.availableSeatCount),
    }));
  }
}
