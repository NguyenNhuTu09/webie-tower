import { z } from 'zod';
import { isValidDate } from '../bookings/booking-period.js';

const dateSchema = z
  .string()
  .refine(isValidDate, 'Ngày phải có dạng YYYY-MM-DD và là ngày có thật');

/** Khoảng ngày theo giờ Việt Nam, tính cả hai ngày. Bỏ trống: từ đầu tháng này đến hôm nay. */
const rangeShape = {
  /** Bỏ trống: mọi tòa trong phạm vi (Admin: tất cả; Manager: các tòa mình quản lý). */
  buildingId: z.coerce.number().int().positive().optional(),
  from: dateSchema.optional(),
  to: dateSchema.optional(),
};

const checkRange = (
  value: { from?: string; to?: string },
  ctx: z.RefinementCtx,
) => {
  if (value.from && value.to && value.from > value.to) {
    ctx.addIssue({
      code: 'custom',
      path: ['to'],
      message: 'to phải bằng hoặc sau from',
    });
  }
};

export const summaryQuerySchema = z.object(rangeShape).superRefine(checkRange);
export type SummaryQuery = z.infer<typeof summaryQuerySchema>;

export const revenueQuerySchema = z
  .object({ ...rangeShape, groupBy: z.enum(['day', 'month']).default('month') })
  .superRefine(checkRange);
export type RevenueQuery = z.infer<typeof revenueQuerySchema>;

export const expiringQuerySchema = z.object({
  buildingId: rangeShape.buildingId,
  /** Hết hạn trong bao nhiêu ngày tới. */
  days: z.coerce.number().int().min(1).max(90).default(7),
});
export type ExpiringQuery = z.infer<typeof expiringQuerySchema>;
