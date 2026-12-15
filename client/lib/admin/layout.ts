import type { SaveLayoutBody } from '@/lib/api/admin';
import type { Prices, RoomDetail, SeatStatus } from '@/lib/api/types';

/** Khớp backend (rooms.schemas.ts) */
export const MAX_GRID_SIZE = 50;
export const MAX_SEATS_PER_ROOM = 500;

export type { SaveLayoutBody };

/** Ghế trong bản nháp sơ đồ. key ổn định cho cả ghế chưa lưu (chưa có id). */
export interface DraftSeat {
  key: string;
  id?: number;
  code: string;
  posX: number;
  posY: number;
  rotation: number;
  status: SeatStatus;
  prices: Prices;
}

export interface LayoutDraft {
  rows: number;
  cols: number;
  seats: DraftSeat[];
}

export const EMPTY_PRICES: Prices = { hour: null, day: null, week: null, month: null, year: null };

let counter = 0;
const newKey = () => `new-${++counter}`;

/** Bản nháp từ dữ liệu phòng. Phòng chưa có lưới: lấy theo vị trí ghế, tối thiểu 3 × 4. */
export function draftFromRoom(room: Pick<RoomDetail, 'layout' | 'seats'>): LayoutDraft {
  const rows = room.layout?.rows ?? Math.max(3, ...room.seats.map((s) => s.posY + 1));
  const cols = room.layout?.cols ?? Math.max(4, ...room.seats.map((s) => s.posX + 1));
  return {
    rows,
    cols,
    seats: room.seats.map((s) => ({
      key: `seat-${s.id}`,
      id: s.id,
      code: s.code,
      posX: s.posX,
      posY: s.posY,
      rotation: s.rotation,
      status: s.status,
      prices: { ...s.prices },
    })),
  };
}

/**
 * Mã ghế kế tiếp theo kiểu đang dùng: ["A-01", "A-02"] -> "A-03", ["B9"] -> "B10".
 * Chưa có ghế nào thì "A-01". Bỏ qua mã đã dùng (không phân biệt hoa thường).
 */
export function nextSeatCode(codes: string[]): string {
  const used = new Set(codes.map((c) => c.toLowerCase()));
  let prefix = 'A-';
  let width = 2;
  let max = 0;
  for (const code of codes) {
    const match = /^(.*?)(\d+)$/.exec(code);
    if (!match) continue;
    const n = Number(match[2]);
    if (n >= max) {
      max = n;
      prefix = match[1];
      width = match[2].length;
    }
  }
  let n = max + 1;
  let code = `${prefix}${String(n).padStart(width, '0')}`;
  while (used.has(code.toLowerCase())) code = `${prefix}${String(++n).padStart(width, '0')}`;
  return code;
}

export function seatAt(draft: LayoutDraft, x: number, y: number): DraftSeat | undefined {
  return draft.seats.find((s) => s.posX === x && s.posY === y);
}

export function addSeat(draft: LayoutDraft, x: number, y: number, prices: Prices): { draft: LayoutDraft; seat: DraftSeat } {
  const seat: DraftSeat = {
    key: newKey(),
    code: nextSeatCode(draft.seats.map((s) => s.code)),
    posX: x,
    posY: y,
    rotation: 0,
    status: 'AVAILABLE',
    prices: { ...prices },
  };
  return { draft: { ...draft, seats: [...draft.seats, seat] }, seat };
}

export function updateSeat(draft: LayoutDraft, key: string, changes: Partial<Omit<DraftSeat, 'key' | 'id'>>): LayoutDraft {
  return { ...draft, seats: draft.seats.map((s) => (s.key === key ? { ...s, ...changes } : s)) };
}

export function removeSeat(draft: LayoutDraft, key: string): LayoutDraft {
  return { ...draft, seats: draft.seats.filter((s) => s.key !== key) };
}

/** Đổi kích thước lưới. Trả lỗi nếu có ghế nằm ngoài lưới mới (phải dời hoặc xóa trước). */
export function resizeGrid(draft: LayoutDraft, rows: number, cols: number): { draft: LayoutDraft } | { error: string } {
  if (!Number.isInteger(rows) || !Number.isInteger(cols) || rows < 1 || cols < 1 || rows > MAX_GRID_SIZE || cols > MAX_GRID_SIZE) {
    return { error: `Lưới từ 1 đến ${MAX_GRID_SIZE} hàng và cột` };
  }
  const outside = draft.seats.filter((s) => s.posX >= cols || s.posY >= rows);
  if (outside.length) {
    return { error: `Ghế ${outside.map((s) => s.code).join(', ')} nằm ngoài lưới mới. Dời hoặc xóa trước khi thu nhỏ.` };
  }
  return { draft: { ...draft, rows, cols } };
}

/** Lỗi cần sửa trước khi lưu: trùng mã (không phân biệt hoa thường), mã rỗng / sai ký tự, quá nhiều ghế. */
export function layoutIssues(draft: LayoutDraft): string[] {
  const issues: string[] = [];
  const seen = new Map<string, string>();
  for (const seat of draft.seats) {
    const code = seat.code.trim();
    if (!code) issues.push(`Ghế ở hàng ${seat.posY + 1}, cột ${seat.posX + 1} chưa có mã`);
    else if (!/^[\p{L}\p{N}._-]+$/u.test(code) || code.length > 20) issues.push(`Mã ghế "${code}" chỉ gồm chữ, số, dấu chấm, gạch ngang, gạch dưới (tối đa 20 ký tự)`);
    const lower = code.toLocaleLowerCase('vi');
    if (code && seen.has(lower)) issues.push(`Mã ghế ${code} bị trùng`);
    seen.set(lower, code);
  }
  if (draft.seats.length > MAX_SEATS_PER_ROOM) issues.push(`Tối đa ${MAX_SEATS_PER_ROOM} ghế mỗi phòng`);
  return issues;
}

export function toLayoutBody(draft: LayoutDraft): SaveLayoutBody {
  return {
    rows: draft.rows,
    cols: draft.cols,
    seats: draft.seats.map((s) => ({
      ...(s.id !== undefined && { id: s.id }),
      code: s.code.trim(),
      posX: s.posX,
      posY: s.posY,
      rotation: s.rotation,
      status: s.status,
      prices: s.prices,
    })),
  };
}

/** So sánh nội dung (bỏ key) để biết bản nháp đã đổi chưa. */
export function sameLayout(a: LayoutDraft, b: LayoutDraft): boolean {
  return JSON.stringify(toLayoutBody(a)) === JSON.stringify(toLayoutBody(b));
}

/** Chữ hàng: 0 -> "A", 25 -> "Z", 26 -> "AA". */
export function rowLabel(index: number): string {
  let n = index;
  let label = '';
  do {
    label = String.fromCharCode(65 + (n % 26)) + label;
    n = Math.floor(n / 26) - 1;
  } while (n >= 0);
  return label;
}
