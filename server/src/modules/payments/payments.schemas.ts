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
