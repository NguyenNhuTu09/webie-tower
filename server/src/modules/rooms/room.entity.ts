import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  type Relation,
} from 'typeorm';
import { TimestampedEntity } from '../../common/timestamped.entity.js';
import { Floor } from '../buildings/floor.entity.js';

export enum RoomStatus {
  ACTIVE = 'ACTIVE',
  MAINTENANCE = 'MAINTENANCE',
  CLOSED = 'CLOSED',
}

/** Khung sơ đồ phòng cho trình đặt ghế dạng lưới. */
export interface RoomLayout {
  rows: number;
  cols: number;
}

@Entity('rooms')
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

  @Column({ type: 'simple-json', nullable: true })
  layout: RoomLayout | null;

  @Column({ type: 'enum', enum: RoomStatus, default: RoomStatus.ACTIVE })
  status: RoomStatus;

  @Column({ name: 'is_whole_rentable', type: 'boolean', default: false })
  isWholeRentable: boolean;

  /** Giá thuê nguyên phòng, số nguyên VND. NULL = không bán theo thời hạn này. */
  @Column({ name: 'price_day', type: 'int', unsigned: true, nullable: true })
  priceDay: number | null;

  @Column({ name: 'price_week', type: 'int', unsigned: true, nullable: true })
  priceWeek: number | null;

  @Column({ name: 'price_month', type: 'int', unsigned: true, nullable: true })
  priceMonth: number | null;

  @Column({ name: 'price_year', type: 'int', unsigned: true, nullable: true })
  priceYear: number | null;
}
