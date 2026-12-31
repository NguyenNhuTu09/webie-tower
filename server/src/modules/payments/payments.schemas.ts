import { z } from 'zod';
import { pageQuerySchema } from '../../common/pagination.js';
import { isValidDate } from '../bookings/booking-period.js';

export const markRefundedSchema = z.object({
  /** Ghi chú: hình thức, mã giao dịch hoàn tiền... */
  note: z.string().trim().min(1).max(255).optional(),
});
export type MarkRefunded = z.infer<typeof markRefundedSchema>;

export const mockCompleteSchema = z.object({
  /** SUCCESS: giả lập thanh toán thành công. FAILED: giả lập thất bại / người dùng hủy. */
  result: z.enum(['SUCCESS', 'FAILED']),
});
export type MockComplete = z.infer<typeof mockCompleteSchema>;

const dateSchema = z
  .string()
  .refine(isValidDate, 'Ngày phải có dạng YYYY-MM-DD và là ngày có thật');

export const staffInvoicesQuerySchema = pageQuerySchema
  .extend({
    buildingId: z.coerce.number().int().positive().optional(),
    /** PAID: đã thu. REFUND_DUE: booking đã hủy, chưa hoàn tiền. REFUNDED: đã hoàn tiền. */
    status: z.enum(['PAID', 'REFUND_DUE', 'REFUNDED']).optional(),
    /** Ngày lập hóa đơn trong khoảng from..to (YYYY-MM-DD, giờ Việt Nam, tính cả hai ngày). */
    from: dateSchema.optional(),
    to: dateSchema.optional(),
    /** Tìm theo số hóa đơn, email hoặc họ tên khách. */
    q: z.string().trim().min(1).max(100).optional(),
  })
  .superRefine((value, ctx) => {
    if (value.from && value.to && value.from > value.to) {
      ctx.addIssue({
        code: 'custom',
        path: ['to'],
        message: 'to phải bằng hoặc sau from',
      });
    }
  });
export type StaffInvoicesQuery = z.infer<typeof staffInvoicesQuerySchema>;

export const myInvoicesQuerySchema = pageQuerySchema.extend({
  /** DRAFT: bản nháp. UNPAID: đã chốt, chưa trả. PAID: đã trả. VOID: đã hủy khi chưa trả. */
  status: z.enum(['DRAFT', 'UNPAID', 'PAID', 'VOID', 'REFUND_DUE', 'REFUNDED']).optional(),
});
export type MyInvoicesQuery = z.infer<typeof myInvoicesQuerySchema>;

/** Ô không bắt buộc: bỏ trống hay null đều lưu NULL. */
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Tối đa ${max} ký tự`)
    .nullish()
    .transform((value) => value || null);

export const invoiceBillingSchema = z
  .object({
    name: z.string().trim().min(1, 'Nhập tên người mua').max(120, 'Tối đa 120 ký tự'),
    company: optionalText(200),
    /** Mã số thuế: 10 số, 13 số (chi nhánh, có thể có gạch nối) hoặc 12 số định danh cá nhân. */
    taxCode: optionalText(14),
    address: optionalText(255),
    /** Nơi nhận email hóa đơn. */
    email: z.email('Email không hợp lệ').max(255),
    phone: optionalText(20),
    note: optionalText(500),
  })
  .superRefine((value, ctx) => {
    if (value.taxCode && !/^(\d{10}(-?\d{3})?|\d{12})$/.test(value.taxCode)) {
      ctx.addIssue({ code: 'custom', path: ['taxCode'], message: 'Mã số thuế gồm 10, 12 hoặc 13 chữ số' });
    }
    if (value.company && !value.taxCode) {
      ctx.addIssue({ code: 'custom', path: ['taxCode'], message: 'Xuất cho công ty cần có mã số thuế' });
    }
    if (value.company && !value.address) {
      ctx.addIssue({ code: 'custom', path: ['address'], message: 'Xuất cho công ty cần có địa chỉ' });
    }
  });
export type InvoiceBilling = z.infer<typeof invoiceBillingSchema>;
