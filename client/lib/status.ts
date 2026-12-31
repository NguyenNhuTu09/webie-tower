/**
 * Một chỗ duy nhất quy định trạng thái hiển thị thế nào (màu + nhãn), theo moodboard:
 * Trống = teal, Giữ chỗ = amber, Đã đặt = navy, còn lại xám.
 */
export type StatusTone = 'available' | 'held' | 'booked' | 'inactive' | 'ended' | 'danger';

export interface StatusView {
  tone: StatusTone;
  label: string;
}

/** Ô ghế / phòng trên sơ đồ chỗ trống. */
export type SlotState = 'AVAILABLE' | 'HELD' | 'BOOKED' | 'UNAVAILABLE';

export const SLOT_STATUS: Record<SlotState, StatusView> = {
  AVAILABLE: { tone: 'available', label: 'Trống' },
  HELD: { tone: 'held', label: 'Giữ chỗ' },
  BOOKED: { tone: 'booked', label: 'Đã đặt' },
  UNAVAILABLE: { tone: 'inactive', label: 'Không khả dụng' },
};

export const BOOKING_STATUS: Record<string, StatusView> = {
  HOLD: { tone: 'held', label: 'Giữ chỗ' },
  PENDING_PAYMENT: { tone: 'held', label: 'Chờ thanh toán' },
  ACTIVE: { tone: 'booked', label: 'Đang thuê' },
  EXPIRED: { tone: 'ended', label: 'Hết hạn' },
  CANCELLED: { tone: 'ended', label: 'Đã hủy' },
};

export const SEAT_STATUS: Record<string, StatusView> = {
  AVAILABLE: { tone: 'available', label: 'Hoạt động' },
  MAINTENANCE: { tone: 'inactive', label: 'Bảo trì' },
  DISABLED: { tone: 'inactive', label: 'Ngừng sử dụng' },
};

export const ROOM_STATUS: Record<string, StatusView> = {
  ACTIVE: { tone: 'available', label: 'Hoạt động' },
  MAINTENANCE: { tone: 'inactive', label: 'Bảo trì' },
  CLOSED: { tone: 'inactive', label: 'Đóng cửa' },
};

export const BUILDING_STATUS: Record<string, StatusView> = {
  ACTIVE: { tone: 'available', label: 'Hoạt động' },
  INACTIVE: { tone: 'inactive', label: 'Tạm ngừng' },
};

export const PAYMENT_STATUS: Record<string, StatusView> = {
  PENDING: { tone: 'held', label: 'Đang chờ' },
  SUCCESS: { tone: 'available', label: 'Thành công' },
  FAILED: { tone: 'danger', label: 'Thất bại' },
  REFUNDED: { tone: 'ended', label: 'Đã hoàn tiền' },
};

/** Tình trạng tiền của hóa đơn (GET /invoices). */
export const INVOICE_STATUS: Record<string, StatusView> = {
  PAID: { tone: 'available', label: 'Đã thu' },
  REFUND_DUE: { tone: 'danger', label: 'Cần hoàn tiền' },
  REFUNDED: { tone: 'ended', label: 'Đã hoàn tiền' },
};

/** Trạng thái hóa đơn trên trang của khách và trên tờ hóa đơn. */
export const MY_INVOICE_STATUS: Record<string, StatusView> = {
  DRAFT: { tone: 'inactive', label: 'Bản nháp' },
  UNPAID: { tone: 'held', label: 'Chưa thanh toán' },
  PAID: { tone: 'available', label: 'Đã thanh toán' },
  VOID: { tone: 'ended', label: 'Đã hủy' },
  REFUND_DUE: { tone: 'held', label: 'Chờ hoàn tiền' },
  REFUNDED: { tone: 'ended', label: 'Đã hoàn tiền' },
};

export const USER_STATUS: Record<string, StatusView> = {
  ACTIVE: { tone: 'available', label: 'Hoạt động' },
  LOCKED: { tone: 'danger', label: 'Đã khóa' },
};

export const ROLE_LABELS: Record<string, string> = {
  ADMIN: 'Quản trị viên',
  MANAGER: 'Quản lý tòa',
  USER: 'Khách thuê',
};

/** Trạng thái lạ (backend thêm mới mà frontend chưa biết) vẫn hiện được, màu xám. */
export function statusView(map: Record<string, StatusView>, value: string): StatusView {
  return map[value] ?? { tone: 'inactive', label: value };
}

/**
 * Ô ghế trên sơ đồ: ghế bảo trì / ngừng hoặc phòng không mở bán thì "không khả dụng";
 * còn lại theo việc bị booking nào chiếm trong kỳ đang xem.
 */
export function seatSlotState(
  seat: { status: string; occupancy: 'FREE' | 'HELD' | 'BOOKED' },
  roomOpen: boolean,
): SlotState {
  if (seat.occupancy === 'BOOKED') return 'BOOKED';
  if (seat.occupancy === 'HELD') return 'HELD';
  if (!roomOpen || seat.status !== 'AVAILABLE') return 'UNAVAILABLE';
  return 'AVAILABLE';
}
