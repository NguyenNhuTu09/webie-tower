import {
  Column,
  Entity,
  JoinColumn,
  OneToOne,
  PrimaryGeneratedColumn,
  type Relation,
} from 'typeorm';
import { Booking } from '../bookings/booking.entity.js';

@Entity('invoices')
export class Invoice {
  @PrimaryGeneratedColumn({ unsigned: true })
  id: number;

  @Column({ name: 'booking_id', type: 'int', unsigned: true, unique: true })
  bookingId: number;

  @OneToOne(() => Booking, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'booking_id' })
  booking?: Relation<Booking>;

  /** vd. INV-2026-000123 */
  @Column({ name: 'invoice_no', length: 32, unique: true })
  invoiceNo: string;

  /** Tổng đã thu: tiền thuê + tiền cọc. */
  @Column({ type: 'bigint', unsigned: true })
  amount: number;

  /** Phần tiền cọc trong amount (hoàn lại khi kết thúc hợp đồng, không phải doanh thu). */
  @Column({ name: 'deposit_amount', type: 'bigint', unsigned: true, default: 0 })
  depositAmount: number;

  @Column({ name: 'issued_at', type: 'datetime', precision: 3 })
  issuedAt: Date;
}
