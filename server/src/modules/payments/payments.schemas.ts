import { z } from 'zod';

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
