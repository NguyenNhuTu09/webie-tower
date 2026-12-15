import { z } from 'zod';

/** Khớp createBuildingSchema / updateBuildingSchema của backend. */
export const buildingFormSchema = z.object({
  name: z.string().trim().min(1, 'Nhập tên tòa nhà').max(150, 'Tối đa 150 ký tự'),
  address: z.string().trim().min(1, 'Nhập địa chỉ').max(255, 'Tối đa 255 ký tự'),
  description: z.string().trim().max(2000, 'Tối đa 2000 ký tự'),
  status: z.enum(['ACTIVE', 'INACTIVE']),
});
export type BuildingForm = z.infer<typeof buildingFormSchema>;

/** Khớp createFloorSchema: số tầng -10..200 (âm là tầng hầm), tên 1..100 ký tự. */
export const floorFormSchema = z.object({
  floorNumber: z
    .number({ error: 'Nhập số tầng' })
    .int('Số tầng là số nguyên')
    .min(-10, 'Thấp nhất là -10')
    .max(200, 'Cao nhất là 200'),
  name: z.string().trim().min(1, 'Nhập tên tầng').max(100, 'Tối đa 100 ký tự'),
  description: z.string().trim().max(500, 'Tối đa 500 ký tự'),
  isBookable: z.boolean(),
  /** Mỗi dòng một tiện ích. */
  amenities: z
    .string()
    .refine((text) => text.split('\n').filter((line) => line.trim()).length <= 20, 'Tối đa 20 dòng')
    .refine((text) => text.split('\n').every((line) => line.trim().length <= 120), 'Mỗi dòng tối đa 120 ký tự'),
});
export type FloorForm = z.infer<typeof floorFormSchema>;

/** Tên gợi ý cho tầng theo số: 0 -> "Tầng trệt", -1 -> "Tầng hầm 1", 5 -> "Tầng 5". */
export function suggestFloorName(floorNumber: number): string {
  if (floorNumber === 0) return 'Tầng trệt';
  if (floorNumber < 0) return `Tầng hầm ${-floorNumber}`;
  return `Tầng ${floorNumber}`;
}

/** Số tầng kế tiếp chưa dùng (tầng cao nhất + 1, hoặc 1 nếu chưa có tầng). */
export function nextFloorNumber(existing: number[]): number {
  return existing.length ? Math.min(200, Math.max(...existing) + 1) : 1;
}
