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

  /** Tổng phải trả: tiền thuê + tiền cọc. */
  @Column({ type: 'bigint', unsigned: true })
  amount: number;

  /** Phần tiền cọc trong amount (hoàn lại khi kết thúc hợp đồng, không phải doanh thu). */
  @Column({ name: 'deposit_amount', type: 'bigint', unsigned: true, default: 0 })
  depositAmount: number;

  /** Lúc khách chốt hóa đơn hoặc bấm thanh toán; NULL = bản nháp. */
  @Column({ name: 'issued_at', type: 'datetime', precision: 3, nullable: true })
  issuedAt: Date | null;

  /** NULL = chưa thanh toán. */
  @Column({ name: 'paid_at', type: 'datetime', precision: 3, nullable: true })
  paidAt: Date | null;

  // Thông tin xuất hóa đơn: lấy sẵn từ tài khoản, khách sửa được khi còn là bản nháp.
  @Column({ name: 'billing_name', length: 120 })
  billingName: string;

  @Column({ name: 'billing_company', type: 'varchar', length: 200, nullable: true })
  billingCompany: string | null;

  @Column({ name: 'billing_tax_code', type: 'varchar', length: 14, nullable: true })
  billingTaxCode: string | null;

  @Column({ name: 'billing_address', type: 'varchar', length: 255, nullable: true })
  billingAddress: string | null;

  @Column({ name: 'billing_email', length: 255 })
  billingEmail: string;

  @Column({ name: 'billing_phone', type: 'varchar', length: 20, nullable: true })
  billingPhone: string | null;

  @Column({ type: 'varchar', length: 500, nullable: true })
  note: string | null;
}
