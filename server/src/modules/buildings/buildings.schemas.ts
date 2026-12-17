import { z } from 'zod';
import { pageQuerySchema } from '../../common/pagination.js';
import { floorPhotoSchema, floorPlanSchema, planImageSchema, planPolygonSchema } from '../../common/plan.js';
import { BuildingStatus } from './building.entity.js';

const atLeastOneField = (value: object) => Object.keys(value).length > 0;

const nameSchema = z.string().trim().min(1).max(150);
const addressSchema = z.string().trim().min(1).max(255);
const descriptionSchema = z.string().trim().max(2000).nullable();
const managerIdSchema = z.number().int().positive().nullable();

export const listBuildingsQuerySchema = pageQuerySchema.extend({
  /** Tìm theo tên hoặc địa chỉ. */
  q: z.string().trim().min(1).max(100).optional(),
  /** Chỉ Admin lọc được tòa đã ngừng hoạt động; người khác luôn chỉ thấy tòa ACTIVE. */
  status: z.enum(BuildingStatus).optional(),
  /** true: chỉ các tòa mình quản lý (Manager), hoặc mọi tòa (Admin), kể cả tòa đã ngừng. */
  managedOnly: z.stringbool().default(false),
});
export type ListBuildingsQuery = z.infer<typeof listBuildingsQuerySchema>;

export const createBuildingSchema = z.object({
  name: nameSchema,
  address: addressSchema,
  description: descriptionSchema.optional(),
  /** Ảnh mặt tiền để chọn tầng. */
  facade: planImageSchema.nullable().optional(),
  status: z.enum(BuildingStatus).default(BuildingStatus.ACTIVE),
  managerId: managerIdSchema.optional(),
});
export type CreateBuilding = z.infer<typeof createBuildingSchema>;

export const updateBuildingSchema = z
  .object({
    name: nameSchema,
    address: addressSchema,
    description: descriptionSchema,
    facade: planImageSchema.nullable(),
    /** Chỉ Admin được đổi trạng thái. */
    status: z.enum(BuildingStatus),
  })
  .partial()
  .refine(atLeastOneField, 'Không có gì để cập nhật');
export type UpdateBuilding = z.infer<typeof updateBuildingSchema>;

export const assignManagerSchema = z.object({
  /** null để bỏ gán Manager. */
  managerId: managerIdSchema,
});
export type AssignManager = z.infer<typeof assignManagerSchema>;

const floorNumberSchema = z.number().int().min(-10).max(200);
const floorNameSchema = z.string().trim().min(1).max(100);

/** Các trường hiển thị của tầng trên sơ đồ ảnh; đều có thể bỏ trống. */
const floorDisplayFields = {
  description: z.string().trim().max(500).nullable(),
  /** false: tầng chỉ để xem (rooftop, hầm xe). */
  isBookable: z.boolean(),
  amenities: z.array(z.string().trim().min(1).max(120)).max(20).nullable(),
  /** Ảnh isometric của tầng (toạ độ pixel trên ảnh) và nhãn chỉ để xem. */
  plan: floorPlanSchema.nullable(),
  /** Vùng của tầng trên ảnh mặt tiền của tòa. */
  facadeShape: planPolygonSchema.nullable(),
  /** Ảnh phối cảnh của tầng, theo thứ tự hiển thị. */
  photos: z.array(floorPhotoSchema).max(20).nullable(),
};

export const createFloorSchema = z.object({
  /** Số tầng để sắp xếp; âm cho tầng hầm. Không trùng trong một tòa. */
  floorNumber: floorNumberSchema,
  name: floorNameSchema,
  ...z.object(floorDisplayFields).partial().shape,
});
export type CreateFloor = z.infer<typeof createFloorSchema>;

export const updateFloorSchema = z
  .object({ floorNumber: floorNumberSchema, name: floorNameSchema, ...floorDisplayFields })
  .partial()
  .refine(atLeastOneField, 'Không có gì để cập nhật');
export type UpdateFloor = z.infer<typeof updateFloorSchema>;
