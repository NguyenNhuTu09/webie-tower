import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
  type Relation,
} from 'typeorm';
import type { PlanImage, PlanShape } from '../../common/plan.js';
import { TimestampedEntity } from '../../common/timestamped.entity.js';
import { Floor } from '../buildings/floor.entity.js';

export enum RoomStatus {
  ACTIVE = 'ACTIVE',
  MAINTENANCE = 'MAINTENANCE',
  CLOSED = 'CLOSED',
}

/** Loại chỗ: quyết định tiện ích, đơn vị giá và cách vẽ trên sơ đồ. */
export enum RoomType {
  HOT_DESK = 'HOT_DESK',
  MEETING = 'MEETING',
  OFFICE = 'OFFICE',
  POD = 'POD',
  HALL = 'HALL',
}

/** Khung sơ đồ phòng cho trình đặt ghế dạng lưới. */
export interface RoomLayout {
  rows: number;
  cols: number;
}

@Entity('rooms')
@Unique('uq_rooms_floor_plan_key', ['floorId', 'planKey'])
export class Room extends TimestampedEntity {
  @PrimaryGeneratedColumn({ unsigned: true })
  id: number;

  @Index('idx_rooms_floor')
  @Column({ name: 'floor_id', type: 'int', unsigned: true })
  floorId: number;

  @ManyToOne(() => Floor, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'floor_id' })
  floor?: Relation<Floor>;

  @Column({ length: 100 })
  name: string;

  @Column({ type: 'int', unsigned: true, default: 0 })
  capacity: number;

  @Column({ type: 'enum', enum: RoomType, default: RoomType.HOT_DESK })
  type: RoomType;

  /** Mã phòng trong file toạ độ xuất từ Blender (unit_id, vd. F04_OFFICE_01); duy nhất trong tầng. */
  @Column({ name: 'plan_key', type: 'varchar', length: 50, nullable: true })
  planKey: string | null;

  /** Vùng bấm của phòng trên ảnh tầng (floors.plan). */
  @Column({ name: 'plan_shape', type: 'simple-json', nullable: true })
  planShape: PlanShape | null;

  /**
   * Ảnh tầng riêng khi hiển thị bố trí của phòng này thay cho ảnh tầng thường,
   * vd. hội trường tầng 7 khi các vách di động được mở.
   */
  @Column({ name: 'plan_image', type: 'simple-json', nullable: true })
  planImage: PlanImage | null;

  @Column({ type: 'simple-json', nullable: true })
  layout: RoomLayout | null;

  @Column({ type: 'enum', enum: RoomStatus, default: RoomStatus.ACTIVE })
  status: RoomStatus;

  @Column({ name: 'is_whole_rentable', type: 'boolean', default: false })
  isWholeRentable: boolean;

  /** Giá thuê nguyên phòng, số nguyên VND. NULL = không bán theo thời hạn này. */
  @Column({ name: 'price_hour', type: 'int', unsigned: true, nullable: true })
  priceHour: number | null;

  @Column({ name: 'price_day', type: 'int', unsigned: true, nullable: true })
  priceDay: number | null;

  @Column({ name: 'price_week', type: 'int', unsigned: true, nullable: true })
  priceWeek: number | null;

  @Column({ name: 'price_month', type: 'int', unsigned: true, nullable: true })
  priceMonth: number | null;

  @Column({ name: 'price_year', type: 'int', unsigned: true, nullable: true })
  priceYear: number | null;

  /** Số tháng tiền cọc khi thuê theo tháng / năm; NULL = theo DEPOSIT_MONTHS chung. */
  @Column({ name: 'deposit_months', type: 'tinyint', unsigned: true, nullable: true })
  depositMonths: number | null;
}
