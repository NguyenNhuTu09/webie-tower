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
import { Booking } from '../bookings/booking.entity.js';

export enum PaymentStatus {
  PENDING = 'PENDING',
  SUCCESS = 'SUCCESS',
  FAILED = 'FAILED',
  REFUNDED = 'REFUNDED',
}

@Entity('payments')
@Index('idx_payments_booking', ['bookingId', 'createdAt'])
export class Payment extends TimestampedEntity {
  @PrimaryGeneratedColumn({ unsigned: true })
  id: number;

  @Column({ name: 'booking_id', type: 'int', unsigned: true })
  bookingId: number;

  @ManyToOne(() => Booking, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'booking_id' })
  booking?: Relation<Booking>;

  /** PAYOS, VNPAY... */
  @Column({ length: 20 })
  provider: string;

  /** Mã đơn của mình gửi sang cổng thanh toán. */
  @Column({ name: 'order_code', length: 64, unique: true })
  orderCode: string;

  /** Mã giao dịch phía cổng; UNIQUE để webhook gọi lặp không ghi nhận hai lần. */
  @Column({
    name: 'provider_txn_id',
    type: 'varchar',
    length: 128,
    nullable: true,
    unique: true,
  })
  providerTxnId: string | null;

  @Column({ type: 'bigint', unsigned: true })
  amount: number;

  @Column({ type: 'enum', enum: PaymentStatus, default: PaymentStatus.PENDING })
  status: PaymentStatus;

  @Column({
    name: 'checkout_url',
    type: 'varchar',
    length: 1024,
    nullable: true,
  })
  checkoutUrl: string | null;

  @Column({ name: 'paid_at', type: 'datetime', precision: 3, nullable: true })
  paidAt: Date | null;

  /** Dữ liệu gốc cổng gửi về, giữ để đối soát. */
  @Column({ name: 'raw_payload', type: 'simple-json', nullable: true })
  rawPayload: Record<string, unknown> | null;
}
