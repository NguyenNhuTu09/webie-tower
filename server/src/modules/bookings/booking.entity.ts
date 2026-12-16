import {
  Check,
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  type Relation,
} from 'typeorm';
import { TimestampedEntity } from '../../common/timestamped.entity.js';
import { User } from '../users/user.entity.js';
import { Room } from '../rooms/room.entity.js';
import { Seat } from '../rooms/seat.entity.js';

/** cancel_reason của booking bị job hủy vì hết thời gian giữ chỗ; webhook trả tiền muộn vẫn kích hoạt lại được nếu chỗ còn trống. */
export const HOLD_EXPIRED_REASON = 'Hết thời gian giữ chỗ';

export enum BookingType {
  SEAT = 'SEAT',
  ROOM = 'ROOM',
}

export enum BookingStatus {
  HOLD = 'HOLD',
  PENDING_PAYMENT = 'PENDING_PAYMENT',
  ACTIVE = 'ACTIVE',
  EXPIRED = 'EXPIRED',
  CANCELLED = 'CANCELLED',
}

export enum PeriodUnit {
  /** Theo giờ, trong giờ mở cửa (xem HOURLY_SLOTS); periodCount = số giờ liền nhau. */
  HOUR = 'HOUR',
  DAY = 'DAY',
  WEEK = 'WEEK',
  MONTH = 'MONTH',
  YEAR = 'YEAR',
}

@Entity('bookings')
@Index('idx_bookings_room_window', ['roomId', 'status', 'startAt', 'endAt'])
@Index('idx_bookings_seat_window', ['seatId', 'status', 'startAt', 'endAt'])
@Index('idx_bookings_user', ['userId', 'createdAt'])
@Index('idx_bookings_status_hold', ['status', 'holdExpiresAt'])
@Index('idx_bookings_status_end', ['status', 'endAt'])
@Check(
  'chk_bookings_type',
  "(booking_type = 'SEAT' AND seat_id IS NOT NULL) OR (booking_type = 'ROOM' AND seat_id IS NULL)",
)
@Check('chk_bookings_window', 'end_at > start_at')
export class Booking extends TimestampedEntity {
  @PrimaryGeneratedColumn({ unsigned: true })
  id: number;

  @Column({ name: 'user_id', type: 'int', unsigned: true })
  userId: number;

  @ManyToOne(() => User, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'user_id' })
  user?: Relation<User>;

  @Column({ name: 'booking_type', type: 'enum', enum: BookingType })
  bookingType: BookingType;

  /** Luôn có giá trị: phòng được thuê, hoặc phòng chứa ghế được thuê. */
  @Column({ name: 'room_id', type: 'int', unsigned: true })
  roomId: number;

  @ManyToOne(() => Room, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'room_id' })
  room?: Relation<Room>;

  /** NULL khi thuê nguyên phòng. */
  @Column({ name: 'seat_id', type: 'int', unsigned: true, nullable: true })
  seatId: number | null;

  @ManyToOne(() => Seat, { onDelete: 'RESTRICT', nullable: true })
  @JoinColumn({ name: 'seat_id' })
  seat?: Relation<Seat> | null;

  @Column({ name: 'start_at', type: 'datetime', precision: 3 })
  startAt: Date;

  @Column({ name: 'end_at', type: 'datetime', precision: 3 })
  endAt: Date;

  @Column({ name: 'period_unit', type: 'enum', enum: PeriodUnit })
  periodUnit: PeriodUnit;

  @Column({ name: 'period_count', type: 'smallint', unsigned: true })
  periodCount: number;

  /** Giá một kỳ, chốt tại lúc đặt (VND). */
  @Column({ name: 'unit_price', type: 'int', unsigned: true })
  unitPrice: number;

  /** Tổng tiền chốt tại lúc đặt (VND). */
  @Column({ name: 'total_amount', type: 'bigint', unsigned: true })
  totalAmount: number;

  /**
   * Tiền cọc chốt lúc đặt (VND), trả cùng tiền thuê; 0 = không cọc (thuê ngắn hạn, gia hạn).
   * Số tiền phải trả = totalAmount + depositAmount.
   */
  @Column({ name: 'deposit_amount', type: 'bigint', unsigned: true, default: 0 })
  depositAmount: number;

  /** Staff đã hoàn cọc cho khách (sau khi hợp đồng kết thúc). */
  @Column({ name: 'deposit_refunded_at', type: 'datetime', precision: 3, nullable: true })
  depositRefundedAt: Date | null;

  /** Ghi chú khi hoàn cọc, vd. khấu trừ hư hỏng. */
  @Column({ name: 'deposit_refund_note', type: 'varchar', length: 255, nullable: true })
  depositRefundNote: string | null;

  @Column({ type: 'enum', enum: BookingStatus, default: BookingStatus.HOLD })
  status: BookingStatus;

  @Column({ name: 'hold_expires_at', type: 'datetime', precision: 3, nullable: true })
  holdExpiresAt: Date | null;

  @Column({ name: 'renewed_from_id', type: 'int', unsigned: true, nullable: true })
  renewedFromId: number | null;

  @ManyToOne(() => Booking, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'renewed_from_id' })
  renewedFrom?: Relation<Booking> | null;

  @Column({ name: 'cancelled_at', type: 'datetime', precision: 3, nullable: true })
  cancelledAt: Date | null;

  @Column({ name: 'cancel_reason', type: 'varchar', length: 255, nullable: true })
  cancelReason: string | null;

  /** Đã gửi email xác nhận booking (job gửi lại nếu còn NULL). */
  @Column({ name: 'confirmation_sent_at', type: 'datetime', precision: 3, nullable: true })
  confirmationSentAt: Date | null;

  /** Đã gửi email nhắc gia hạn. */
  @Column({ name: 'reminder_sent_at', type: 'datetime', precision: 3, nullable: true })
  reminderSentAt: Date | null;
}
