import { z } from 'zod';

/**
 * Sơ đồ dạng ảnh (mặt tiền tòa nhà, ảnh isometric của tầng): toạ độ tính bằng pixel
 * trên ảnh gốc width × height, gốc (0, 0) ở góc trên bên trái. Frontend vẽ lớp SVG
 * với viewBox = "0 0 width height" phủ lên ảnh.
 */

/** Một điểm [x, y] trên ảnh. */
export type PlanPoint = [number, number];

/**
 * Ảnh sơ đồ: `image` là đường dẫn tĩnh của web (bắt đầu bằng "/"), URL https,
 * hoặc public_id trên Cloudinary.
 */
export interface PlanImage {
  image: string;
  width: number;
  height: number;
}

/** Nhãn chỉ để xem trên sơ đồ tầng (lễ tân, lõi thang...). */
export interface PlanLabel {
  title: string;
  subtitle: string | null;
  point: PlanPoint;
}

export interface FloorPlan extends PlanImage {
  labels: PlanLabel[];
}

/** Ảnh phối cảnh của tầng (render 3D hoặc ảnh chụp), xem trong thư viện ảnh ở trang sơ đồ tầng. */
export interface FloorPhoto {
  /** Đường dẫn tĩnh, URL https hoặc public_id Cloudinary, như ảnh sơ đồ */
  image: string;
  caption: string | null;
  /** Ảnh của bố trí hội trường gộp (vd. hội nghị toàn sàn tầng 7): hiện trước khi xem hội trường */
  forHall: boolean;
}

/** Vùng bấm của một phòng trên ảnh tầng, kèm chỗ đặt nhãn tên phòng. */
export interface PlanShape {
  points: PlanPoint[];
  label: PlanPoint | null;
}

const MAX_COORD = 20_000;
const coordSchema = z.number().min(-MAX_COORD).max(MAX_COORD);

export const planPointSchema = z.tuple([coordSchema, coordSchema]);
export const planPolygonSchema = z.array(planPointSchema).min(3).max(64);

export const planImageRefSchema = z
  .string()
  .trim()
  .min(1)
  .max(255)
  .regex(/^(\/(?!\/)[^\s]*|https:\/\/[^\s]+|[\w][\w./-]*)$/, 'Ảnh phải là đường dẫn bắt đầu bằng /, URL https hoặc public_id Cloudinary');

const sizeSchema = z.number().int().min(1).max(MAX_COORD);

export const planImageSchema = z.object({
  image: planImageRefSchema,
  width: sizeSchema,
  height: sizeSchema,
});

export const planLabelSchema = z.object({
  title: z.string().trim().min(1).max(60),
  subtitle: z.string().trim().max(80).nullable().default(null),
  point: planPointSchema,
});

export const floorPlanSchema = planImageSchema.extend({
  labels: z.array(planLabelSchema).max(50).default([]),
});

export const planShapeSchema = z.object({
  points: planPolygonSchema,
  label: planPointSchema.nullable().default(null),
});

export const floorPhotoSchema = z.object({
  image: planImageRefSchema,
  caption: z.string().trim().max(120).nullable().default(null),
  forHall: z.boolean().default(false),
});

/** Kích thước ảnh tầng do script Blender render ra. */
export const DEFAULT_FLOOR_PLAN_SIZE = { width: 2000, height: 1250 } as const;

/** Đọc cột simple-json khi lấy bằng câu SQL thô (MariaDB trả về chuỗi). */
export function parseJsonColumn<T>(value: unknown): T | null {
  if (value === null || value === undefined) return null;
  if (typeof value !== 'string') return value as T;
  try {
    return JSON.parse(value) as T;
  } catch {
    return null;
  }
}
