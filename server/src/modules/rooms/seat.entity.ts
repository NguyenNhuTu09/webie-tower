import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
  type Relation,
} from 'typeorm';
import { TimestampedEntity } from '../../common/timestamped.entity.js';
import { Room } from './room.entity.js';

export enum SeatStatus {
  AVAILABLE = 'AVAILABLE',
  MAINTENANCE = 'MAINTENANCE',
  DISABLED = 'DISABLED',
}

@Entity('seats')
@Unique('uq_seats_room_code', ['roomId', 'code'])
@Unique('uq_seats_room_position', ['roomId', 'posX', 'posY'])
export class Seat extends TimestampedEntity {
  @PrimaryGeneratedColumn({ unsigned: true })
  id: number;

  @Column({ name: 'room_id', type: 'int', unsigned: true })
  roomId: number;

  @ManyToOne(() => Room, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'room_id' })
  room?: Relation<Room>;

  /** Mã ghế người dùng nhìn thấy, vd. A-01. */
  @Column({ length: 20 })
  code: string;

  /** Cột và hàng trên lưới của phòng (bắt đầu từ 0). */
  @Column({ name: 'pos_x', type: 'smallint', unsigned: true })
  posX: number;

  @Column({ name: 'pos_y', type: 'smallint', unsigned: true })
  posY: number;

  /** Góc xoay (độ), dành cho trình vẽ tự do ở giai đoạn 2. */
  @Column({ type: 'smallint', default: 0 })
  rotation: number;

  @Column({ type: 'enum', enum: SeatStatus, default: SeatStatus.AVAILABLE })
  status: SeatStatus;

  @Column({ name: 'price_day', type: 'int', unsigned: true, nullable: true })
  priceDay: number | null;

  @Column({ name: 'price_week', type: 'int', unsigned: true, nullable: true })
  priceWeek: number | null;

  @Column({ name: 'price_month', type: 'int', unsigned: true, nullable: true })
  priceMonth: number | null;

  @Column({ name: 'price_year', type: 'int', unsigned: true, nullable: true })
  priceYear: number | null;
}
