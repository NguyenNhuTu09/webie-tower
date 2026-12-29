import { randomBytes } from 'node:crypto';
import {
  HttpStatus,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { DataSource, type EntityManager } from 'typeorm';
import { AppException } from '../../common/app-exception.js';
import { env } from '../../config/env.js';
import { Booking, BookingStatus, HOLD_EXPIRED_REASON } from '../bookings/booking.entity.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import {
  BookingsService,
  type BookingAccess,
} from '../bookings/bookings.service.js';
import { canManageBuilding } from '../rooms/rooms.service.js';
import { BuildingStatus } from '../buildings/building.entity.js';
import type { User } from '../users/user.entity.js';
import { paginate, type Paginated } from '../../common/pagination.js';
import { Invoice } from './invoice.entity.js';
import {
  INVOICE_FROM_SQL,
  INVOICE_STATUS_SQL,
  invoiceFilter,
  toStaffInvoice,
  type InvoiceTotals,
  type StaffInvoiceResponse,
} from './invoice-list.js';
import type { StaffInvoicesQuery } from './payments.schemas.js';
import {
  PAYMENT_PROVIDER,
  type PaymentProvider,
  type VerifiedWebhook,
} from './payment-provider.js';
import { Payment, PaymentStatus } from './payment.entity.js';

export interface PaymentResponse {
  id: number;
  bookingId: number;
  provider: string;
  orderCode: string;
  amount: number;
  status: PaymentStatus;
  checkoutUrl: string | null;
  paidAt: Date | null;
  /** Hóa đơn của booking, khi lần thanh toán này kích hoạt booking. */
  invoiceId: number | null;
  /** Đã nhận tiền nhưng booking không được kích hoạt (đã hủy / chỗ bị lấy): cần hoàn tiền thủ công. */
  refundRequired: boolean;
  createdAt: Date;
}

export interface InvoiceResponse {
  id: number;
  invoiceNo: string;
  bookingId: number;
  /** Tổng đã thu: tiền thuê + cọc. */
  amount: number;
  /** Tiền thuê (amount - depositAmount). */
  rentAmount: number;
  /** Tiền cọc, hoàn lại khi kết thúc hợp đồng; 0 khi không cọc. */
  depositAmount: number;
  issuedAt: Date;
}

export type WebhookOutcome =
  | 'ACTIVATED'
  | 'ALREADY_PROCESSED'
  | 'PAYMENT_FAILED'
  | 'AMOUNT_MISMATCH'
  | 'PAID_BUT_NOT_ACTIVATED';

const PAYABLE = [BookingStatus.HOLD, BookingStatus.PENDING_PAYMENT];

@Injectable()
export class PaymentsService {
  private readonly logger = new Logger(PaymentsService.name);

  constructor(
    private readonly dataSource: DataSource,
    private readonly bookings: BookingsService,
    private readonly notifications: NotificationsService,
    @Inject(PAYMENT_PROVIDER) private readonly provider: PaymentProvider,
  ) {}

  /**
   * Tạo lần thanh toán cho booking của mình và trả link thanh toán.
   * Ghi Payment PENDING và chuyển booking sang PENDING_PAYMENT trong transaction, commit rồi mới gọi cổng,
   * để cổng chậm không giữ khóa. Gọi lại khi đã có lần thanh toán PENDING thì trả lại lần đó.
   */
  async start(
    viewer: User,
    bookingId: number,
    now = new Date(),
  ): Promise<PaymentResponse> {
    const result = await this.dataSource.transaction(
      'READ COMMITTED',
      async (manager) => {
        const access = await this.bookings.requireVisible(
          viewer,
          bookingId,
          manager,
          true,
        );
        if (access.userId !== viewer.id) {
          throw new AppException(
            HttpStatus.FORBIDDEN,
            'NOT_BOOKING_OWNER',
            'Chỉ người đặt mới thanh toán booking này',
          );
        }
        const booking = await manager
          .getRepository(Booking)
          .findOneByOrFail({ id: bookingId });
        if (!PAYABLE.includes(booking.status)) {
          throw new AppException(
            HttpStatus.CONFLICT,
            'BOOKING_NOT_PAYABLE',
            'Booking không ở trạng thái chờ thanh toán',
          );
        }
        if (
          !booking.holdExpiresAt ||
          booking.holdExpiresAt.getTime() <= now.getTime()
        ) {
          throw new AppException(
            HttpStatus.CONFLICT,
            'HOLD_EXPIRED',
            'Đã hết thời gian giữ chỗ, vui lòng đặt lại',
          );
        }

        const payments = manager.getRepository(Payment);
        const pending = await payments.findOne({
          where: {
            bookingId,
            status: PaymentStatus.PENDING,
            provider: this.provider.name,
          },
          order: { createdAt: 'DESC' },
        });
        if (pending?.checkoutUrl)
          return {
            payment: pending,
            needsCheckout: false,
            holdExpiresAt: booking.holdExpiresAt,
          };

        // Lần đầu chuyển sang chờ thanh toán: cho thêm một khoảng giữ chỗ để người dùng kịp thanh toán.
        let holdExpiresAt = booking.holdExpiresAt;
        if (booking.status === BookingStatus.HOLD) {
          const extended = new Date(
            now.getTime() + env().BOOKING_HOLD_MINUTES * 60_000,
          );
          if (extended > holdExpiresAt) holdExpiresAt = extended;
          await manager.getRepository(Booking).update(bookingId, {
            status: BookingStatus.PENDING_PAYMENT,
            holdExpiresAt,
            updatedAt: now,
          });
        }

        const payment =
          pending ??
          (await payments.save(
            payments.create({
              bookingId,
              provider: this.provider.name,
              orderCode: newOrderCode(),
              providerTxnId: null,
              // Tiền thuê + cọc (nếu có) trả trong một lần.
              amount: Number(booking.totalAmount) + Number(booking.depositAmount),
              status: PaymentStatus.PENDING,
              checkoutUrl: null,
              paidAt: null,
              rawPayload: null,
            }),
          ));
        return { payment, needsCheckout: true, holdExpiresAt };
      },
    );

    const payment = result.payment;
    if (result.needsCheckout) {
      const session = await this.provider.createCheckout({
        orderCode: payment.orderCode,
        amount: Number(payment.amount),
        description: `Webie Tower - booking #${bookingId}`,
        expiresAt: result.holdExpiresAt,
      });
      await this.dataSource.getRepository(Payment).update(payment.id, {
        checkoutUrl: session.checkoutUrl,
        updatedAt: new Date(),
      });
    }
    return (await this.listForBooking(viewer, bookingId)).find(
      (p) => p.id === payment.id,
    )!;
  }

  async listForBooking(
    viewer: User,
    bookingId: number,
  ): Promise<PaymentResponse[]> {
    await this.bookings.requireVisible(viewer, bookingId);
    const rows: Array<Record<string, unknown>> = await this.dataSource.query(
      `SELECT p.id, p.booking_id AS bookingId, p.provider, p.order_code AS orderCode, p.amount, p.status,
              p.checkout_url AS checkoutUrl, p.paid_at AS paidAt, p.created_at AS createdAt,
              p.raw_payload AS rawPayload,
              b.status AS bookingStatus, i.id AS invoiceId
         FROM payments p
         JOIN bookings b ON b.id = p.booking_id
         LEFT JOIN invoices i ON i.booking_id = p.booking_id AND p.status IN ('SUCCESS', 'REFUNDED')
        WHERE p.booking_id = ?
        ORDER BY p.created_at DESC, p.id DESC`,
      [bookingId],
    );
    return rows.map(toPaymentResponse);
  }

  /** Webhook từ cổng: kiểm tra chữ ký trước tiên, xử lý idempotent theo mã giao dịch. */
  async handleWebhook(
    providerName: string,
    body: unknown,
    headers: Record<string, string | string[] | undefined> = {},
  ): Promise<{ ok: true; outcome: WebhookOutcome }> {
    if (providerName.toUpperCase() !== this.provider.name) {
      throw new NotFoundException('Cổng thanh toán không được hỗ trợ');
    }
    const event = this.provider.verifyWebhook(body, headers);
    if (!event) {
      throw new AppException(
        HttpStatus.BAD_REQUEST,
        'INVALID_SIGNATURE',
        'Chữ ký webhook không hợp lệ',
      );
    }
    const outcome = await this.dataSource.transaction(
      'READ COMMITTED',
      (manager) => this.applyWebhook(manager, event),
    );
    if (outcome === 'ACTIVATED') {
      // Gửi ngay sau khi commit; lỗi thì job định kỳ gửi lại.
      const [row] = await this.dataSource.query<Array<{ bookingId: number }>>(
        'SELECT booking_id AS bookingId FROM payments WHERE order_code = ?',
        [event.orderCode],
      );
      void this.notifications.sendConfirmation(Number(row.bookingId)).catch(() => undefined);
    }
    return { ok: true, outcome };
  }

  /** Admin / Manager của tòa ghi nhận đã hoàn tiền thủ công cho một lần thanh toán. */
  async markRefunded(
    viewer: User,
    paymentId: number,
    note: string | undefined,
  ): Promise<PaymentResponse> {
    const bookingId = await this.dataSource.transaction(
      'READ COMMITTED',
      async (manager) => {
        const payment = await manager
          .getRepository(Payment)
          .findOne({
            where: { id: paymentId },
            lock: { mode: 'pessimistic_write' },
          });
        if (!payment) throw new NotFoundException('Không tìm thấy thanh toán');
        const access = await this.bookings.requireVisible(
          viewer,
          payment.bookingId,
          manager,
        );
        if (!isStaffOf(viewer, access))
          throw new NotFoundException('Không tìm thấy thanh toán');

        const booking = await manager
          .getRepository(Booking)
          .findOneByOrFail({ id: payment.bookingId });
        const flagged = payment.rawPayload?.refundRequired === true;
        if (
          payment.status !== PaymentStatus.SUCCESS ||
          (booking.status !== BookingStatus.CANCELLED && !flagged)
        ) {
          throw new AppException(
            HttpStatus.CONFLICT,
            'PAYMENT_NOT_REFUNDABLE',
            'Chỉ hoàn tiền được lần thanh toán thành công của booking đã hủy, hoặc lần trả tiền thừa',
          );
        }
        await manager.getRepository(Payment).update(paymentId, {
          status: PaymentStatus.REFUNDED,
          rawPayload: {
            ...payment.rawPayload,
            refund: {
              byUserId: viewer.id,
              note: note ?? null,
              at: new Date().toISOString(),
            },
          },
          updatedAt: new Date(),
        });
        // Hoàn cả lần thanh toán của booking đã hủy là hoàn luôn tiền cọc nằm trong đó.
        if (booking.status === BookingStatus.CANCELLED && Number(booking.depositAmount) > 0 && !booking.depositRefundedAt) {
          await manager.getRepository(Booking).update(booking.id, {
            depositRefundedAt: new Date(),
            depositRefundNote: 'Hoàn cùng tiền thuê khi hủy booking',
            updatedAt: new Date(),
          });
        }
        return payment.bookingId;
      },
    );
    return (await this.listForBooking(viewer, bookingId)).find(
      (p) => p.id === paymentId,
    )!;
  }

  /** Danh sách hóa đơn cho Admin (mọi tòa) và Manager (tòa của mình), kèm tổng tiền theo bộ lọc. */
  async listInvoices(
    viewer: User,
    query: StaffInvoicesQuery,
  ): Promise<Paginated<StaffInvoiceResponse> & { totals: InvoiceTotals }> {
    const { where, params } = invoiceFilter(viewer, query);
    const [sum] = await this.dataSource.query<Array<Record<string, unknown>>>(
      `SELECT COUNT(*) AS total, COALESCE(SUM(i.amount), 0) AS amount,
              COALESCE(SUM(i.deposit_amount), 0) AS depositAmount
         ${INVOICE_FROM_SQL}
        WHERE ${where}`,
      params,
    );
    const rows: Array<Record<string, unknown>> = await this.dataSource.query(
      `SELECT i.id, i.invoice_no AS invoiceNo, i.amount, i.deposit_amount AS depositAmount, i.issued_at AS issuedAt,
              ${INVOICE_STATUS_SQL} AS status, b.id AS bookingId,
              u.id AS userId, u.email AS userEmail, u.full_name AS userFullName,
              bd.id AS buildingId, bd.name AS buildingName, f.id AS floorId, f.name AS floorName,
              r.id AS roomId, r.name AS roomName, s.id AS seatId, s.code AS seatCode
         ${INVOICE_FROM_SQL}
        WHERE ${where}
        ORDER BY i.issued_at DESC, i.id DESC LIMIT ? OFFSET ?`,
      [...params, query.limit, (query.page - 1) * query.limit],
    );
    const amount = Number(sum.amount);
    const depositAmount = Number(sum.depositAmount);
    return {
      ...paginate(rows.map(toStaffInvoice), Number(sum.total), query),
      totals: { amount, rentAmount: amount - depositAmount, depositAmount },
    };
  }

  async getInvoice(viewer: User, id: number): Promise<InvoiceResponse> {
    const invoice = await this.dataSource
      .getRepository(Invoice)
      .findOneBy({ id });
    if (!invoice) throw new NotFoundException('Không tìm thấy hóa đơn');
    try {
      await this.bookings.requireVisible(viewer, invoice.bookingId);
    } catch {
      throw new NotFoundException('Không tìm thấy hóa đơn');
    }
    return {
      id: invoice.id,
      invoiceNo: invoice.invoiceNo,
      bookingId: invoice.bookingId,
      amount: Number(invoice.amount),
      rentAmount: Number(invoice.amount) - Number(invoice.depositAmount),
      depositAmount: Number(invoice.depositAmount),
      issuedAt: invoice.issuedAt,
    };
  }

  private async applyWebhook(
    manager: EntityManager,
    event: VerifiedWebhook,
  ): Promise<WebhookOutcome> {
    const payments = manager.getRepository(Payment);
    const payment = await payments.findOne({
      where: { orderCode: event.orderCode },
      lock: { mode: 'pessimistic_write' },
    });
    if (!payment) throw new NotFoundException('Không tìm thấy đơn thanh toán');
    if (
      payment.status !== PaymentStatus.PENDING &&
      payment.status !== PaymentStatus.FAILED
    ) {
      return 'ALREADY_PROCESSED';
    }

    const now = new Date();
    if (!event.success) {
      await payments.update(payment.id, {
        status: PaymentStatus.FAILED,
        rawPayload: event.raw as never,
        updatedAt: now,
      });
      return 'PAYMENT_FAILED';
    }
    if (event.amount !== Number(payment.amount)) {
      this.logger.warn(
        `Webhook ${event.orderCode}: số tiền nhận ${event.amount} khác số tiền cần thu ${payment.amount}; không kích hoạt booking`,
      );
      await payments.update(payment.id, {
        status: PaymentStatus.FAILED,
        rawPayload: event.raw as never,
        updatedAt: now,
      });
      return 'AMOUNT_MISMATCH';
    }

    await payments.update(payment.id, {
      status: PaymentStatus.SUCCESS,
      providerTxnId: event.providerTxnId,
      paidAt: now,
      rawPayload: event.raw as never,
      updatedAt: now,
    });

    // Khóa phòng rồi đến booking, cùng thứ tự với lúc tạo booking.
    const [ref] = await manager.query<Array<{ roomId: number }>>(
      'SELECT room_id AS roomId FROM bookings WHERE id = ?',
      [payment.bookingId],
    );
    await manager.query('SELECT id FROM rooms WHERE id = ? FOR UPDATE', [
      ref.roomId,
    ]);
    const booking = await manager
      .getRepository(Booking)
      .findOneOrFail({
        where: { id: payment.bookingId },
        lock: { mode: 'pessimistic_write' },
      });

    // Booking bị job hủy vì hết giữ chỗ vẫn được kích hoạt nếu chỗ còn trống (xử lý như giữ chỗ hết hạn).
    const cancelledForHold =
      booking.status === BookingStatus.CANCELLED && booking.cancelReason === HOLD_EXPIRED_REASON;
    if (!PAYABLE.includes(booking.status) && !cancelledForHold) {
      this.logger.warn(
        `Booking #${booking.id} đã ${booking.status} khi nhận tiền; cần hoàn tiền thủ công`,
      );
      await this.flagRefund(manager, payment.id, event.raw);
      return 'PAID_BUT_NOT_ACTIVATED';
    }
    // Giữ chỗ đã hết hạn: chỉ kích hoạt nếu chỗ vẫn chưa có ai khác lấy.
    const holdExpired =
      !booking.holdExpiresAt ||
      booking.holdExpiresAt.getTime() <= now.getTime();
    if (
      holdExpired &&
      (await this.bookings.hasConflict(
        manager,
        booking,
        booking,
        now,
        booking.id,
      ))
    ) {
      await manager.getRepository(Booking).update(booking.id, {
        status: BookingStatus.CANCELLED,
        cancelledAt: now,
        cancelReason:
          'Thanh toán sau khi hết giữ chỗ và chỗ đã có người khác đặt; cần hoàn tiền',
        updatedAt: now,
      });
      await this.flagRefund(manager, payment.id, event.raw);
      return 'PAID_BUT_NOT_ACTIVATED';
    }

    await manager.getRepository(Booking).update(booking.id, {
      status: BookingStatus.ACTIVE,
      holdExpiresAt: null,
      cancelledAt: null,
      cancelReason: null,
      updatedAt: now,
    });
    await manager.getRepository(Invoice).save(
      manager.getRepository(Invoice).create({
        bookingId: booking.id,
        invoiceNo: invoiceNumber(booking.id, now),
        amount: Number(booking.totalAmount) + Number(booking.depositAmount),
        depositAmount: Number(booking.depositAmount),
        issuedAt: now,
      }),
    );
    return 'ACTIVATED';
  }

  private async flagRefund(
    manager: EntityManager,
    paymentId: number,
    raw: Record<string, unknown>,
  ) {
    await manager
      .getRepository(Payment)
      .update(paymentId, {
        rawPayload: { ...raw, refundRequired: true },
        updatedAt: new Date(),
      });
  }
}

/** Mã đơn gửi cổng: khó đoán, vì trang thanh toán giả lập chỉ cần biết mã này. */
export function newOrderCode(): string {
  return `WT${Date.now().toString(36).toUpperCase()}${randomBytes(6).toString('hex').toUpperCase()}`;
}

/** INV-2026-000123, theo năm phát hành (giờ Việt Nam) và id booking. */
export function invoiceNumber(bookingId: number, issuedAt: Date): string {
  const vnYear = new Date(issuedAt.getTime() + 7 * 3_600_000).getUTCFullYear();
  return `INV-${vnYear}-${String(bookingId).padStart(6, '0')}`;
}

function isStaffOf(viewer: User, access: BookingAccess): boolean {
  return canManageBuilding(viewer, {
    managerId: access.managerId,
    status: BuildingStatus.ACTIVE,
  });
}

function toPaymentResponse(row: Record<string, unknown>): PaymentResponse {
  const status = row.status as PaymentStatus;
  return {
    id: Number(row.id),
    bookingId: Number(row.bookingId),
    provider: String(row.provider),
    orderCode: String(row.orderCode),
    amount: Number(row.amount),
    status,
    checkoutUrl: (row.checkoutUrl as string | null) ?? null,
    paidAt: (row.paidAt as Date | null) ?? null,
    invoiceId:
      row.invoiceId === null || row.invoiceId === undefined
        ? null
        : Number(row.invoiceId),
    refundRequired:
      status === PaymentStatus.SUCCESS &&
      (row.bookingStatus === BookingStatus.CANCELLED ||
        hasRefundFlag(row.rawPayload)),
    createdAt: row.createdAt as Date,
  };
}

function hasRefundFlag(raw: unknown): boolean {
  if (typeof raw !== 'string' || raw === '') return false;
  try {
    return (
      (JSON.parse(raw) as { refundRequired?: unknown }).refundRequired === true
    );
  } catch {
    return false;
  }
}
