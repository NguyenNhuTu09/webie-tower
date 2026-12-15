import { z } from 'zod';
import { planImageSchema, planPointSchema, planShapeSchema } from '../../common/plan.js';
import { RoomStatus, RoomType } from './room.entity.js';
import { SeatKind, SeatStatus } from './seat.entity.js';

const atLeastOneField = (value: object) => Object.keys(value).length > 0;

/** Giới hạn sơ đồ lưới: đủ cho một sàn open space lớn, đủ nhỏ để lưu trong một request. */
export const MAX_GRID_SIZE = 50;
export const MAX_SEATS_PER_ROOM = 500;

/** Giá một kỳ, số nguyên VND (cột INT UNSIGNED). null = không bán theo kỳ này. */
const priceSchema = z.number().int().min(1).max(4_294_967_295).nullable();

/** Bảng giá theo giờ / ngày / tuần / tháng / năm. Gửi thiếu mức nào thì mức đó giữ nguyên (khi sửa) hoặc là null (khi tạo). */
export const pricesSchema = z
  .object({
    hour: priceSchema,
    day: priceSchema,
    week: priceSchema,
    month: priceSchema,
    year: priceSchema,
  })
  .partial();
export type PricesInput = z.infer<typeof pricesSchema>;

const roomNameSchema = z.string().trim().min(1).max(100);
const capacitySchema = z.number().int().min(0).max(10_000);
/** unit_id trong file toạ độ Blender, vd. F04_OFFICE_01. */
export const planKeySchema = z
  .string()
  .trim()
  .min(1)
  .max(50)
  .regex(/^[A-Za-z0-9._-]+$/, 'Mã sơ đồ chỉ gồm chữ không dấu, số, dấu chấm, gạch ngang, gạch dưới');
/** Số phòng con tối đa của một phòng gộp. */
export const MAX_COMBINED_ROOMS = 20;
/** id các phòng con cùng tầng mà phòng này gộp lại (hội trường); [] = không gộp. */
const combinesSchema = z
  .array(z.number().int().positive())
  .max(MAX_COMBINED_ROOMS)
  .transform((ids) => [...new Set(ids)].sort((a, b) => a - b));

const gridSchema = z.object({
  rows: z.number().int().min(1).max(MAX_GRID_SIZE),
  cols: z.number().int().min(1).max(MAX_GRID_SIZE),
});

export const createRoomSchema = z.object({
  name: roomNameSchema,
  capacity: capacitySchema.default(0),
  type: z.enum(RoomType).default(RoomType.HOT_DESK),
  planKey: planKeySchema.nullable().default(null),
  /** Vùng bấm của phòng trên ảnh tầng. */
  planShape: planShapeSchema.nullable().default(null),
  /** Ảnh tầng riêng khi hiển thị bố trí của phòng này (vd. hội trường gộp). */
  planImage: planImageSchema.nullable().default(null),
  /** Phòng con cùng tầng mà phòng này gộp lại; đặt phòng này thì khóa các phòng con và ngược lại. */
  combines: combinesSchema.default([]),
  status: z.enum(RoomStatus).default(RoomStatus.ACTIVE),
  /** true: cho thuê nguyên phòng, cần ít nhất một mức giá phòng. */
  isWholeRentable: z.boolean().default(false),
  /** Giá thuê nguyên phòng. */
  prices: pricesSchema.default({}),
  /** Kích thước lưới; ghế được thêm bằng PUT /rooms/:id/layout. */
  layout: gridSchema.nullable().default(null),
});
export type CreateRoom = z.infer<typeof createRoomSchema>;

export const updateRoomSchema = z
  .object({
    name: roomNameSchema,
    capacity: capacitySchema,
    type: z.enum(RoomType),
    planKey: planKeySchema.nullable(),
    planShape: planShapeSchema.nullable(),
    planImage: planImageSchema.nullable(),
    combines: combinesSchema,
    status: z.enum(RoomStatus),
    isWholeRentable: z.boolean(),
    prices: pricesSchema,
  })
  .partial()
  .refine(atLeastOneField, 'Không có gì để cập nhật');
export type UpdateRoom = z.infer<typeof updateRoomSchema>;

const seatCodeSchema = z
  .string()
  .trim()
  .min(1)
  .max(20)
  .regex(
    /^[\p{L}\p{N}._-]+$/u,
    'Mã ghế chỉ gồm chữ, số, dấu chấm, gạch ngang, gạch dưới',
  );
const positionSchema = z
  .number()
  .int()
  .min(0)
  .max(MAX_GRID_SIZE - 1);

export const layoutSeatSchema = z.object({
  /** Có id: sửa ghế đang có. Không có id: tạo ghế mới. */
  id: z.number().int().positive().optional(),
  code: seatCodeSchema,
  /** Cột trên lưới, từ 0 đến cols - 1. */
  posX: positionSchema,
  /** Hàng trên lưới, từ 0 đến rows - 1. */
  posY: positionSchema,
  rotation: z.number().int().min(-359).max(359).default(0),
  /** Bỏ trống: ghế mới là AVAILABLE, ghế cũ giữ nguyên. */
  status: z.enum(SeatStatus).optional(),
  /** Bỏ trống: ghế mới lấy defaultSeatPrices, ghế cũ giữ nguyên giá. */
  prices: pricesSchema.optional(),
});
export type LayoutSeat = z.infer<typeof layoutSeatSchema>;

/**
 * Toàn bộ sơ đồ phòng. Ghế đang có mà không nằm trong danh sách sẽ bị xóa
 * (trừ ghế đã từng có booking: trả 409 SEAT_HAS_BOOKINGS).
 */
export const saveLayoutSchema = z
  .object({
    rows: gridSchema.shape.rows,
    cols: gridSchema.shape.cols,
    /** Giá mặc định cho các ghế mới không gửi prices. */
    defaultSeatPrices: pricesSchema.optional(),
    seats: z.array(layoutSeatSchema).max(MAX_SEATS_PER_ROOM),
  })
  .superRefine((layout, ctx) => {
    for (const issue of findLayoutIssues(layout)) {
      ctx.addIssue({
        code: 'custom',
        path: issue.path,
        message: issue.message,
      });
    }
  });
export type SaveLayout = z.infer<typeof saveLayoutSchema>;

export interface LayoutIssue {
  path: (string | number)[];
  message: string;
}

/** Ghế nằm ngoài lưới, trùng ô, trùng mã (không phân biệt hoa thường như collation của MariaDB) hoặc trùng id. */
export function findLayoutIssues(layout: {
  rows: number;
  cols: number;
  seats: Array<Pick<LayoutSeat, 'id' | 'code' | 'posX' | 'posY'>>;
}): LayoutIssue[] {
  const issues: LayoutIssue[] = [];
  const cells = new Map<string, number>();
  const codes = new Map<string, number>();
  const ids = new Map<number, number>();

  layout.seats.forEach((seat, index) => {
    if (seat.posX >= layout.cols || seat.posY >= layout.rows) {
      issues.push({
        path: ['seats', index],
        message: `Ghế ${seat.code} ở ô (${seat.posX}, ${seat.posY}) nằm ngoài lưới ${layout.cols} cột × ${layout.rows} hàng`,
      });
    }
    const cell = `${seat.posX},${seat.posY}`;
    if (cells.has(cell)) {
      issues.push({
        path: ['seats', index, 'posX'],
        message: `Ô (${seat.posX}, ${seat.posY}) đã có ghế ở vị trí ${cells.get(cell)}`,
      });
    } else cells.set(cell, index);

    const code = seat.code.toLocaleLowerCase('vi');
    if (codes.has(code)) {
      issues.push({
        path: ['seats', index, 'code'],
        message: `Mã ghế ${seat.code} bị trùng`,
      });
    } else codes.set(code, index);

    if (seat.id !== undefined) {
      if (ids.has(seat.id)) {
        issues.push({
          path: ['seats', index, 'id'],
          message: `Ghế id ${seat.id} xuất hiện hai lần`,
        });
      } else ids.set(seat.id, index);
    }
  });
  return issues;
}

export const updateSeatSchema = z
  .object({
    code: seatCodeSchema,
    /** MAINTENANCE / DISABLED: không cho đặt mới, booking đang có giữ nguyên. */
    status: z.enum(SeatStatus),
    prices: pricesSchema,
    kind: z.enum(SeatKind),
    /** Vị trí ghế trên ảnh tầng; null để bỏ. */
    planPoint: planPointSchema.nullable(),
  })
  .partial()
  .refine(atLeastOneField, 'Không có gì để cập nhật');
export type UpdateSeat = z.infer<typeof updateSeatSchema>;
