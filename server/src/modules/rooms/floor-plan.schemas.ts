import { z } from 'zod';
import { planImageRefSchema, planPointSchema, planPolygonSchema } from '../../common/plan.js';
import { MAX_SEATS_PER_ROOM, planKeySchema } from './rooms.schemas.js';

/**
 * File toạ độ do script Blender (render_slot_views.py) xuất cho một tầng, cộng thêm ảnh.
 * Các trường khác trong file (floor, type, capacity, area_m2, cam...) được bỏ qua.
 */
export const importFloorPlanSchema = z.object({
  /** Ảnh isometric của tầng. Bỏ trống: giữ ảnh đang có. */
  image: planImageRefSchema.optional(),
  /** Kích thước ảnh gốc (pixel); mặc định 2000 × 1250 như script render. */
  width: z.number().int().min(1).max(20_000).optional(),
  height: z.number().int().min(1).max(20_000).optional(),
  /** Nhãn chỉ để xem. Bỏ trống: giữ nhãn đang có. */
  labels: z
    .array(
      z.object({
        t: z.string().trim().min(1).max(60),
        s: z.string().trim().max(80).optional(),
        pt: planPointSchema,
      }),
    )
    .max(50)
    .optional(),
  /** Vùng bấm của phòng, ghép với phòng có planKey = id. */
  units: z
    .array(
      z.object({
        id: planKeySchema,
        poly: planPolygonSchema,
        /** Chỗ đặt nhãn tên phòng. */
        lab: planPointSchema.optional(),
      }),
    )
    .max(100)
    .default([]),
  /** Điểm của từng ghế, gán lần lượt cho ghế của phòng theo thứ tự mã ghế. */
  seats: z
    .array(
      z.object({
        pt: planPointSchema,
        /** "bar": quầy cửa sổ; khác: bàn thường. */
        kind: z.string().max(20).optional(),
      }),
    )
    .max(MAX_SEATS_PER_ROOM)
    .default([]),
  /** planKey của phòng nhận các điểm ghế; bỏ trống khi tầng chỉ có một phòng có ghế. */
  seatRoom: planKeySchema.optional(),
});
export type ImportFloorPlan = z.infer<typeof importFloorPlanSchema>;
