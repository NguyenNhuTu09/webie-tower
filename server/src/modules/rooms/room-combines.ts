import { HttpStatus } from '@nestjs/common';
import type { EntityManager } from 'typeorm';
import { AppException } from '../../common/app-exception.js';
import { occupyingBookingSql } from '../bookings/occupancy.sql.js';
import type { Room } from './room.entity.js';

/** GROUP_CONCAT "3,5,7" → [3, 5, 7]. */
export function parseIdList(value: unknown): number[] {
  if (value === null || value === undefined || value === '') return [];
  return String(value as string | number).split(',').map(Number);
}

/**
 * Thay danh sách phòng con của phòng gộp `hall`. Phòng con phải cùng tầng, khác chính nó,
 * và chỉ gộp một cấp: hội trường không là phòng con của phòng khác, phòng con không là hội trường.
 * Không cho gộp khi hội trường và phòng con đang có booking chiếm chỗ trùng giờ (sẽ thành đặt trùng).
 */
export async function setCombines(
  manager: EntityManager,
  hall: Pick<Room, 'id' | 'floorId'>,
  partIds: number[],
  now = new Date(),
): Promise<void> {
  if (partIds.includes(hall.id)) {
    throw new AppException(HttpStatus.BAD_REQUEST, 'COMBINE_INVALID', 'Phòng không gộp chính nó');
  }
  if (partIds.length > 0) {
    const parts = await manager.query<Array<{ id: number; floorId: number }>>(
      `SELECT id, floor_id AS floorId FROM rooms WHERE id IN (${partIds.map(() => '?').join(', ')})`,
      partIds,
    );
    if (parts.length !== partIds.length || parts.some((p) => Number(p.floorId) !== hall.floorId)) {
      throw new AppException(HttpStatus.BAD_REQUEST, 'COMBINE_INVALID', 'Phòng con phải là phòng có thật, cùng tầng với phòng gộp');
    }
    const [{ hallIsPart }] = await manager.query<Array<{ hallIsPart: string | number }>>(
      'SELECT COUNT(*) AS hallIsPart FROM room_combines WHERE part_room_id = ?',
      [hall.id],
    );
    const nestedParts = await manager.query<Array<{ id: number }>>(
      `SELECT DISTINCT hall_room_id AS id FROM room_combines WHERE hall_room_id IN (${partIds.map(() => '?').join(', ')})`,
      partIds,
    );
    if (Number(hallIsPart) > 0 || nestedParts.length > 0) {
      throw new AppException(HttpStatus.BAD_REQUEST, 'COMBINE_NESTED', 'Chỉ gộp một cấp: phòng gộp không nằm trong phòng gộp khác, phòng con không phải phòng gộp');
    }
    const [{ overlap }] = await manager.query<Array<{ overlap: string | number }>>(
      `SELECT COUNT(*) AS overlap
         FROM bookings hb JOIN bookings pb
           ON pb.room_id IN (${partIds.map(() => '?').join(', ')})
          AND pb.start_at < hb.end_at AND pb.end_at > hb.start_at
        WHERE hb.room_id = ? AND hb.end_at > ? AND pb.end_at > ?
          AND ${occupyingBookingSql('hb')} AND ${occupyingBookingSql('pb')}`,
      [...partIds, hall.id, now, now, now, now],
    );
    if (Number(overlap) > 0) {
      throw new AppException(HttpStatus.CONFLICT, 'COMBINE_HAS_OVERLAP', 'Phòng gộp và phòng con đang có booking trùng giờ; xử lý các booking đó trước khi gộp');
    }
  }
  await manager.query('DELETE FROM room_combines WHERE hall_room_id = ?', [hall.id]);
  if (partIds.length > 0) {
    await manager.query(
      `INSERT INTO room_combines (hall_room_id, part_room_id) VALUES ${partIds.map(() => '(?, ?)').join(', ')}`,
      partIds.flatMap((part) => [hall.id, part]),
    );
  }
}
