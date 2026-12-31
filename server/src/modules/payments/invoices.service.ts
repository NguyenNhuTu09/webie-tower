import { HttpStatus, Injectable, NotFoundException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { AppException } from '../../common/app-exception.js';
import { paginate, type Paginated } from '../../common/pagination.js';
import { BookingsService } from '../bookings/bookings.service.js';
import { affected, NotificationsService } from '../notifications/notifications.service.js';
import type { User } from '../users/user.entity.js';
import {
  INVOICE_FROM_SQL,
  INVOICE_STATUS_SQL,
  InvoiceStatus,
  toInvoicePlace,
  type StaffInvoiceResponse,
} from './invoice-list.js';
import type { InvoiceBilling, MyInvoicesQuery } from './payments.schemas.js';

export interface InvoiceResponse {
  id: number;
  invoiceNo: string;
  bookingId: number;
  status: InvoiceStatus;
  /** Tổng phải trả: tiền thuê + cọc. */
  amount: number;
  /** Tiền thuê (amount - depositAmount). */
  rentAmount: number;
  /** Tiền cọc, hoàn lại khi kết thúc hợp đồng; 0 khi không cọc. */
  depositAmount: number;
  createdAt: Date;
  /** Lúc khách chốt hóa đơn (hoặc bấm thanh toán); null khi còn là bản nháp. */
  issuedAt: Date | null;
  paidAt: Date | null;
  /** Hạn thanh toán = hạn giữ chỗ; chỉ có khi DRAFT / UNPAID. */
  dueAt: Date | null;
  billing: InvoiceBilling;
  booking: StaffInvoiceResponse['booking'];
}

/**
 * Hóa đơn phía khách. Bản nháp có ngay khi đặt chỗ và sửa được thông tin xuất hóa đơn;
 * chốt thì thành UNPAID và gửi email; trả tiền xong thì PAID và khóa hẳn.
 * Số tiền luôn lấy từ booking, khách không sửa được.
 */
@Injectable()
export class InvoicesService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly bookings: BookingsService,
    private readonly notifications: NotificationsService,
  ) {}

  async listMine(viewer: User, query: MyInvoicesQuery): Promise<Paginated<InvoiceResponse>> {
    const where = ['b.user_id = ?'];
    const params: unknown[] = [viewer.id];
    if (query.status) {
      where.push(`${INVOICE_STATUS_SQL} = ?`);
      params.push(query.status);
    }
    const whereSql = where.join(' AND ');
    const [{ total }] = await this.dataSource.query<Array<{ total: string | number }>>(
      `SELECT COUNT(*) AS total ${INVOICE_FROM_SQL} WHERE ${whereSql}`,
      params,
    );
    const rows = await this.select(`${whereSql} ORDER BY i.id DESC LIMIT ? OFFSET ?`, [
      ...params,
      query.limit,
      (query.page - 1) * query.limit,
    ]);
    return paginate(rows, Number(total), query);
  }

  /** Chủ booking, Admin, Manager của tòa; người khác nhận 404. */
  async get(viewer: User, id: number): Promise<InvoiceResponse> {
    const [invoice] = await this.select('i.id = ?', [id]);
    if (!invoice) throw new NotFoundException('Không tìm thấy hóa đơn');
    try {
      await this.bookings.requireVisible(viewer, invoice.bookingId);
    } catch (error) {
      if (error instanceof NotFoundException) throw new NotFoundException('Không tìm thấy hóa đơn');
      throw error;
    }
    return invoice;
  }

  /** Sửa thông tin xuất hóa đơn, chỉ khi còn là bản nháp. */
  async updateBilling(viewer: User, id: number, input: InvoiceBilling): Promise<InvoiceResponse> {
    await this.requireOwn(viewer, id, InvoiceStatus.DRAFT);
    const result: unknown = await this.dataSource.query(
      `UPDATE invoices SET billing_name = ?, billing_company = ?, billing_tax_code = ?, billing_address = ?,
              billing_email = ?, billing_phone = ?, note = ?
        WHERE id = ? AND issued_at IS NULL AND paid_at IS NULL`,
      [input.name, input.company, input.taxCode, input.address, input.email, input.phone, input.note, id],
    );
    if (affected(result) === 0) throw notAllowed(InvoiceStatus.DRAFT);
    return this.get(viewer, id);
  }

  /** Chốt bản nháp: DRAFT -> UNPAID, rồi gửi hóa đơn qua email. */
  async finalize(viewer: User, id: number, now = new Date()): Promise<InvoiceResponse> {
    await this.requireOwn(viewer, id, InvoiceStatus.DRAFT);
    const result: unknown = await this.dataSource.query(
      'UPDATE invoices SET issued_at = ? WHERE id = ? AND issued_at IS NULL AND paid_at IS NULL',
      [now, id],
    );
    if (affected(result) === 0) throw notAllowed(InvoiceStatus.DRAFT);
    const invoice = await this.get(viewer, id);
    void this.notifications.sendInvoice(invoice.bookingId);
    return invoice;
  }

  /** Mở lại để sửa: UNPAID -> DRAFT. */
  async reopen(viewer: User, id: number): Promise<InvoiceResponse> {
    await this.requireOwn(viewer, id, InvoiceStatus.UNPAID);
    const result: unknown = await this.dataSource.query(
      'UPDATE invoices SET issued_at = NULL WHERE id = ? AND issued_at IS NOT NULL AND paid_at IS NULL',
      [id],
    );
    if (affected(result) === 0) throw notAllowed(InvoiceStatus.UNPAID);
    return this.get(viewer, id);
  }

  private async requireOwn(viewer: User, id: number, wanted: InvoiceStatus): Promise<void> {
    const invoice = await this.get(viewer, id);
    const access = await this.bookings.requireVisible(viewer, invoice.bookingId);
    if (access.userId !== viewer.id) {
      throw new AppException(HttpStatus.FORBIDDEN, 'NOT_BOOKING_OWNER', 'Chỉ người đặt mới sửa được hóa đơn này');
    }
    if (invoice.status !== wanted) throw notAllowed(wanted);
  }

  private async select(whereAndTail: string, params: unknown[]): Promise<InvoiceResponse[]> {
    const rows: Array<Record<string, unknown>> = await this.dataSource.query(
      `SELECT i.id, i.invoice_no AS invoiceNo, i.amount, i.deposit_amount AS depositAmount,
              i.issued_at AS issuedAt, i.paid_at AS paidAt, b.created_at AS createdAt, b.hold_expires_at AS holdExpiresAt,
              i.billing_name AS billingName, i.billing_company AS billingCompany, i.billing_tax_code AS billingTaxCode,
              i.billing_address AS billingAddress, i.billing_email AS billingEmail, i.billing_phone AS billingPhone, i.note,
              ${INVOICE_STATUS_SQL} AS status, b.id AS bookingId,
              bd.id AS buildingId, bd.name AS buildingName, f.id AS floorId, f.name AS floorName,
              r.id AS roomId, r.name AS roomName, s.id AS seatId, s.code AS seatCode
         ${INVOICE_FROM_SQL}
        WHERE ${whereAndTail}`,
      params,
    );
    return rows.map(toInvoice);
  }
}

function toInvoice(row: Record<string, unknown>): InvoiceResponse {
  const text = (value: unknown) => (value as string | null) ?? null;
  const amount = Number(row.amount);
  const depositAmount = Number(row.depositAmount);
  const status = row.status as InvoiceStatus;
  const open = status === InvoiceStatus.DRAFT || status === InvoiceStatus.UNPAID;
  return {
    id: Number(row.id),
    invoiceNo: String(row.invoiceNo),
    bookingId: Number(row.bookingId),
    status,
    amount,
    rentAmount: amount - depositAmount,
    depositAmount,
    createdAt: row.createdAt as Date,
    issuedAt: (row.issuedAt as Date | null) ?? null,
    paidAt: (row.paidAt as Date | null) ?? null,
    dueAt: open ? ((row.holdExpiresAt as Date | null) ?? null) : null,
    billing: {
      name: String(row.billingName),
      company: text(row.billingCompany),
      taxCode: text(row.billingTaxCode),
      address: text(row.billingAddress),
      email: String(row.billingEmail),
      phone: text(row.billingPhone),
      note: text(row.note),
    },
    booking: toInvoicePlace(row),
  };
}

function notAllowed(wanted: InvoiceStatus): AppException {
  return wanted === InvoiceStatus.DRAFT
    ? new AppException(HttpStatus.CONFLICT, 'INVOICE_NOT_DRAFT', 'Chỉ sửa hoặc chốt được hóa đơn còn là bản nháp')
    : new AppException(HttpStatus.CONFLICT, 'INVOICE_NOT_UNPAID', 'Chỉ mở lại được hóa đơn đã chốt và chưa thanh toán');
}
