import { Injectable, Logger } from '@nestjs/common';
import { Mailer, type MailSendOptions } from '@nestjs/mail';
import { DataSource } from 'typeorm';
import { env } from '../../config/env.js';
import {
  confirmationMail,
  invoiceMail,
  renewalReminderMail,
  type BookingMailData,
} from './booking-mails.js';

/** Số email tối đa mỗi loại trong một lần chạy job, để một lần gọi cron không chạy quá lâu. */
const BATCH_SIZE = 50;

/**
 * Gửi email theo booking. Mỗi email "nhận việc" bằng một câu UPDATE ... WHERE ... IS NULL
 * trước khi gửi, nên cron và webhook chạy cùng lúc cũng không gửi trùng; gửi lỗi thì trả lại NULL để lần sau gửi lại.
 */
@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(
    private readonly dataSource: DataSource,
    private readonly mailer: Mailer,
  ) {}

  /** Gửi email xác nhận cho một booking vừa kích hoạt. Không ném lỗi: job sẽ gửi lại nếu thất bại. */
  async sendConfirmation(bookingId: number): Promise<boolean> {
    return this.claimAndSend(
      bookingId,
      'confirmation_sent_at',
      confirmationMail,
    );
  }

  /** Gửi hóa đơn khách vừa chốt. Không ném lỗi: khách vẫn xem được hóa đơn trong tài khoản. */
  async sendInvoice(bookingId: number): Promise<boolean> {
    try {
      await this.mailer.send(invoiceMail(await this.loadMailData(bookingId)));
      return true;
    } catch (error) {
      this.logger.error(
        `Không gửi được hóa đơn của booking #${bookingId}: ${error instanceof Error ? error.message : String(error)}`,
      );
      return false;
    }
  }

  /** Email xác nhận còn thiếu của các booking ACTIVE. */
  async sendPendingConfirmations(): Promise<number> {
    const rows = await this.dataSource.query<Array<{ id: number }>>(
      `SELECT id FROM bookings WHERE status = 'ACTIVE' AND confirmation_sent_at IS NULL ORDER BY id LIMIT ?`,
      [BATCH_SIZE],
    );
    let sent = 0;
    for (const row of rows) {
      if (await this.sendConfirmation(Number(row.id))) sent++;
    }
    return sent;
  }

  /**
   * Nhắc gia hạn RENEWAL_REMINDER_DAYS ngày trước khi hết hạn, một lần cho mỗi booking.
   * Bỏ qua booking ngắn hơn khoảng nhắc (thuê 1 ngày thì không cần nhắc) và booking đã được gia hạn.
   */
  async sendDueReminders(now = new Date()): Promise<number> {
    const days = env().RENEWAL_REMINDER_DAYS;
    const until = new Date(now.getTime() + days * 86_400_000);
    const rows = await this.dataSource.query<Array<{ id: number }>>(
      `SELECT b.id FROM bookings b
        WHERE b.status = 'ACTIVE' AND b.reminder_sent_at IS NULL
          AND b.end_at > ? AND b.end_at <= ?
          AND TIMESTAMPDIFF(SECOND, b.start_at, b.end_at) > ?
          AND NOT EXISTS (
            SELECT 1 FROM bookings n
             WHERE n.renewed_from_id = b.id AND n.status IN ('HOLD', 'PENDING_PAYMENT', 'ACTIVE')
          )
        ORDER BY b.end_at LIMIT ?`,
      [now, until, days * 86_400, BATCH_SIZE],
    );
    let sent = 0;
    for (const row of rows) {
      if (
        await this.claimAndSend(
          Number(row.id),
          'reminder_sent_at',
          renewalReminderMail,
        )
      )
        sent++;
    }
    return sent;
  }

  private async claimAndSend(
    bookingId: number,
    column: 'confirmation_sent_at' | 'reminder_sent_at',
    build: (data: BookingMailData) => MailSendOptions,
  ): Promise<boolean> {
    const claimed = await this.dataSource.query<{ affectedRows?: number }>(
      `UPDATE bookings SET ${column} = ? WHERE id = ? AND status = 'ACTIVE' AND ${column} IS NULL`,
      [new Date(), bookingId],
    );
    if (!affected(claimed)) return false;

    try {
      const data = await this.loadMailData(bookingId);
      await this.mailer.send(build(data));
      return true;
    } catch (error) {
      this.logger.error(
        `Không gửi được email (${column}) cho booking #${bookingId}: ${error instanceof Error ? error.message : String(error)}`,
      );
      await this.dataSource.query(
        `UPDATE bookings SET ${column} = NULL WHERE id = ?`,
        [bookingId],
      );
      return false;
    }
  }

  private async loadMailData(bookingId: number): Promise<BookingMailData> {
    const [row] = await this.dataSource.query<Array<Record<string, unknown>>>(
      `SELECT b.id, u.email, u.full_name AS fullName, bd.name AS buildingName, r.name AS roomName,
              s.code AS seatCode, b.start_at AS startAt, b.end_at AS endAt, b.total_amount AS totalAmount,
              b.deposit_amount AS depositAmount, i.invoice_no AS invoiceNo, i.id AS invoiceId,
              i.billing_name AS billingName, i.billing_email AS billingEmail, b.hold_expires_at AS dueAt
         FROM bookings b
         JOIN users u ON u.id = b.user_id
         JOIN rooms r ON r.id = b.room_id
         JOIN floors f ON f.id = r.floor_id
         JOIN buildings bd ON bd.id = f.building_id
         LEFT JOIN seats s ON s.id = b.seat_id
         LEFT JOIN invoices i ON i.booking_id = b.id
        WHERE b.id = ?`,
      [bookingId],
    );
    return {
      bookingId,
      email: String(row.email),
      fullName: String(row.fullName),
      buildingName: String(row.buildingName),
      roomName: String(row.roomName),
      seatCode: (row.seatCode as string | null) ?? null,
      startAt: row.startAt as Date,
      endAt: row.endAt as Date,
      totalAmount: Number(row.totalAmount),
      depositAmount: Number(row.depositAmount ?? 0),
      invoiceNo: (row.invoiceNo as string | null) ?? null,
      invoiceUrl: row.invoiceId ? `${clientUrl()}/invoices/${Number(row.invoiceId)}` : null,
      billingName: (row.billingName as string | null) || String(row.fullName),
      billingEmail: (row.billingEmail as string | null) || String(row.email),
      dueAt: (row.dueAt as Date | null) ?? null,
    };
  }
}

/** Địa chỉ frontend: domain đầu tiên trong CLIENT_URL. */
function clientUrl(): string {
  return env().CLIENT_URL.split(',')[0].trim().replace(/\/+$/, '');
}

/** Số dòng bị ảnh hưởng của một câu UPDATE chạy qua DataSource.query (mysql2 trả ResultSetHeader). */
export function affected(result: unknown): number {
  if (Array.isArray(result)) return affected(result[1] ?? result[0]);
  if (result && typeof result === 'object' && 'affectedRows' in result) {
    return Number((result as { affectedRows: number }).affectedRows);
  }
  return 0;
}
