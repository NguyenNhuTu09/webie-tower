/**
 * Kiểu dữ liệu backend trả về.
 *
 * Swagger của backend chỉ mô tả body / query gửi lên (xem schema.d.ts, sinh bằng `npm run gen:api`),
 * chưa mô tả response, nên kiểu response viết tay ở đây, khớp với các mapper trong server/src.
 * Mỗi bước thêm kiểu cho nhóm API mà bước đó gắn vào.
 */

export type UserRole = 'ADMIN' | 'MANAGER' | 'USER';
export type UserStatus = 'ACTIVE' | 'LOCKED';

/** server/src/modules/users/user.mapper.ts */
export interface User {
  id: number;
  email: string;
  fullName: string;
  phone: string | null;
  role: UserRole;
  status: UserStatus;
  /** ISO 8601, UTC */
  createdAt: string;
}

/** POST /auth/refresh */
export interface TokenPair {
  accessToken: string;
  refreshToken: string;
  /** Số giây access token còn hiệu lực */
  expiresIn: number;
}

/** POST /auth/login, POST /auth/register */
export interface AuthResponse extends TokenPair {
  user: User;
}

/** server/src/common/pagination.ts */
export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
}

/** Định dạng lỗi chung: server/src/common/http-exception.filter.ts */
export interface ErrorBody {
  statusCode: number;
  message: string | string[];
  errorCode: string;
}

/** GET /health (khi database hỏng, backend trả 503 với errorCode DATABASE_UNAVAILABLE) */
export interface HealthStatus {
  status: 'ok';
  database: 'up';
  timestamp: string;
}

// ---------- Tòa nhà, tầng, phòng, ghế (server/src/modules/buildings, rooms) ----------

export type BuildingStatus = 'ACTIVE' | 'INACTIVE';
export type RoomStatus = 'ACTIVE' | 'MAINTENANCE' | 'CLOSED';
export type SeatStatus = 'AVAILABLE' | 'MAINTENANCE' | 'DISABLED';
export type PeriodUnit = 'HOUR' | 'DAY' | 'WEEK' | 'MONTH' | 'YEAR';

/** Giá VND theo kỳ; null = không bán theo kỳ đó */
export interface Prices {
  hour: number | null;
  day: number | null;
  week: number | null;
  month: number | null;
  year: number | null;
}

// ---------- Sơ đồ dạng ảnh (server/src/common/plan.ts) ----------

/** Điểm [x, y] tính bằng pixel trên ảnh gốc. */
export type PlanPoint = [number, number];

/** Ảnh sơ đồ: đường dẫn tĩnh ("/..."), URL https, hoặc public_id Cloudinary. */
export interface PlanImage {
  image: string;
  width: number;
  height: number;
}

export interface PlanLabel {
  title: string;
  subtitle: string | null;
  point: PlanPoint;
}

export interface FloorPlan extends PlanImage {
  labels: PlanLabel[];
}

/** Vùng bấm của phòng trên ảnh tầng. */
export interface PlanShape {
  points: PlanPoint[];
  label: PlanPoint | null;
}

export type RoomType = 'HOT_DESK' | 'MEETING' | 'OFFICE' | 'POD' | 'HALL';
export type SeatKind = 'DESK' | 'WINDOW_BAR';

export interface BuildingCounts {
  floorCount: number;
  seatCount: number;
  /** Ghế còn trống tại thời điểm hiện tại */
  availableSeatCount: number;
}

export interface Building extends BuildingCounts {
  id: number;
  name: string;
  address: string;
  description: string | null;
  /** Ảnh mặt tiền để chọn tầng */
  facade: PlanImage | null;
  status: BuildingStatus;
  /** Chỉ Admin / Manager thấy; người khác nhận null */
  manager: { id: number; fullName: string; email: string } | null;
  createdAt: string;
  updatedAt: string;
}

/** Ảnh phối cảnh của tầng */
export interface FloorPhoto {
  /** Đường dẫn tĩnh, URL https hoặc public_id Cloudinary */
  image: string;
  caption: string | null;
  /** Ảnh của bố trí hội trường gộp: hiện trước khi đang xem hội trường */
  forHall: boolean;
}

export interface Floor {
  id: number;
  buildingId: number;
  floorNumber: number;
  name: string;
  description: string | null;
  /** false: tầng chỉ để xem (rooftop, hầm xe) */
  isBookable: boolean;
  amenities: string[];
  /** Ảnh isometric của tầng */
  plan: FloorPlan | null;
  /** Vùng của tầng trên ảnh mặt tiền */
  facadeShape: PlanPoint[] | null;
  /** Ảnh phối cảnh của tầng, theo thứ tự hiển thị */
  photos: FloorPhoto[];
  roomCount: number;
  seatCount: number;
  availableSeatCount: number;
}

export interface BuildingDetail extends Building {
  floors: Floor[];
}

export interface RoomLayout {
  rows: number;
  cols: number;
}

export interface Room {
  id: number;
  floorId: number;
  buildingId: number;
  name: string;
  capacity: number;
  type: RoomType;
  /** Mã phòng trong file toạ độ Blender */
  planKey: string | null;
  planShape: PlanShape | null;
  /** Ảnh tầng riêng khi hiển thị bố trí của phòng này (hội trường gộp); null = dùng ảnh tầng */
  planImage: PlanImage | null;
  /** id phòng con mà phòng này gộp lại (hội trường) */
  combines: number[];
  /** id các phòng gộp chứa phòng này */
  combinedIn: number[];
  status: RoomStatus;
  isWholeRentable: boolean;
  /** Giá thuê nguyên phòng */
  prices: Prices;
  layout: RoomLayout | null;
  seatCount: number;
  availableSeatCount: number;
  /** Lúc này không có booking nào chiếm phòng (kể cả ghế lẻ và phòng gộp liên quan) */
  isFreeNow: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Seat {
  id: number;
  roomId: number;
  code: string;
  /** Cột trên lưới, từ 0 */
  posX: number;
  /** Hàng trên lưới, từ 0 */
  posY: number;
  rotation: number;
  kind: SeatKind;
  /** Vị trí trên ảnh tầng */
  planPoint: PlanPoint | null;
  status: SeatStatus;
  prices: Prices;
  isFreeNow: boolean;
}

/** GET /floors/:id/plan */
export interface FloorPlanDetail {
  building: { id: number; name: string; facade: PlanImage | null };
  floor: Floor;
  rooms: Room[];
  seats: Seat[];
}

/** POST /floors/:id/plan/import */
export interface FloorPlanImportResult {
  floor: Floor;
  rooms: { matched: number; unmatchedKeys: string[]; withoutShape: Array<{ id: number; name: string }> };
  seats: { roomId: number | null; matched: number; extraPoints: number; withoutPoint: string[] };
}

export interface RoomDetail extends Room {
  floor: { id: number; floorNumber: number; name: string };
  building: { id: number; name: string };
  seats: Seat[];
}

// ---------- Chỗ trống (server/src/modules/bookings) ----------

export type SeatOccupancy = 'FREE' | 'HELD' | 'BOOKED';

/** Một khung giờ trong GET /rooms/:id/hours */
export interface HourSlot {
  /** Giờ bắt đầu khung (giờ Việt Nam), 0–23 */
  hour: number;
  startAt: string;
  endAt: string;
  /** PAST khi khung đã bắt đầu */
  state: SeatOccupancy | 'PAST';
  available: boolean;
}

/** GET /rooms/:id/hours: khung giờ còn trống trong một ngày, cả phòng hoặc một ghế */
export interface RoomHours {
  roomId: number;
  seatId: number | null;
  date: string;
  /** Giá một giờ; null khi không cho thuê theo giờ */
  priceHour: number | null;
  slots: HourSlot[];
}

export interface SeatAvailability {
  id: number;
  code: string;
  posX: number;
  posY: number;
  status: SeatStatus;
  /** Ghế mở bán và trống trong cả khoảng thời gian */
  available: boolean;
  /** BOOKED: có booking ACTIVE; HELD: chỉ có booking đang giữ chỗ; FREE: không bị chiếm */
  occupancy: SeatOccupancy;
}

export interface RoomAvailability {
  roomId: number;
  /** Ngày đầu (YYYY-MM-DD, giờ Việt Nam) */
  from: string;
  /** Ngày cuối, tính cả ngày này */
  to: string;
  startAt: string;
  endAt: string;
  /** Thuê được nguyên phòng trong cả khoảng */
  wholeRoomAvailable: boolean;
  seats: SeatAvailability[];
}

// ---------- Booking (server/src/modules/bookings) ----------

export type BookingType = 'SEAT' | 'ROOM';
export type BookingStatus = 'HOLD' | 'PENDING_PAYMENT' | 'ACTIVE' | 'EXPIRED' | 'CANCELLED';

export interface Booking {
  id: number;
  userId: number;
  user: { id: number; email: string; fullName: string };
  bookingType: BookingType;
  building: { id: number; name: string };
  floor: { id: number; name: string };
  room: { id: number; name: string };
  /** null khi thuê nguyên phòng */
  seat: { id: number; code: string } | null;
  periodUnit: PeriodUnit;
  periodCount: number;
  /** UTC; 00:00 giờ Việt Nam của ngày bắt đầu */
  startAt: string;
  /** UTC; 00:00 giờ Việt Nam của ngày sau ngày cuối (không tính) */
  endAt: string;
  unitPrice: number;
  /** Tiền thuê */
  totalAmount: number;
  /** Tiền cọc (thuê theo tháng / năm), hoàn lại khi kết thúc hợp đồng; 0 = không cọc */
  depositAmount: number;
  /** Số tiền thanh toán: tiền thuê + cọc */
  payableAmount: number;
  depositRefundedAt: string | null;
  depositRefundNote: string | null;
  status: BookingStatus;
  /** HOLD / PENDING_PAYMENT đã quá hạn giữ chỗ: chỗ đã được nhả */
  holdExpired: boolean;
  holdExpiresAt: string | null;
  renewedFromId: number | null;
  cancelledAt: string | null;
  cancelReason: string | null;
  /** Hóa đơn của booking (bản nháp có ngay khi đặt); null với booking cũ chưa từng thanh toán */
  invoiceId: number | null;
  createdAt: string;
}

/** POST /bookings/quote */
export interface Quote {
  bookingType: BookingType;
  roomId: number;
  seatId: number | null;
  periodUnit: PeriodUnit;
  periodCount: number;
  startDate: string;
  /** Giờ bắt đầu (giờ Việt Nam) khi periodUnit = HOUR, còn lại null */
  startHour: number | null;
  /** Ngày cuối (YYYY-MM-DD, giờ Việt Nam), tính cả ngày này */
  lastDay: string;
  startAt: string;
  endAt: string;
  unitPrice: number;
  /** Tiền thuê */
  totalAmount: number;
  /** Tiền cọc; 0 = không cọc. Gia hạn không thu cọc mới */
  depositAmount: number;
  /** Tiền thuê + cọc */
  payableAmount: number;
  /** Còn trống tại lúc báo giá (chưa giữ chỗ) */
  available: boolean;
}

/** Lượt thanh toán của booking (POST /bookings/:id/payments). checkoutUrl có thể là đường dẫn tương đối /api/... */
export interface Payment {
  id: number;
  bookingId: number;
  provider: string;
  orderCode: string;
  amount: number;
  status: PaymentStatus;
  checkoutUrl: string | null;
  paidAt: string | null;
  /** Hóa đơn của booking, khi lần thanh toán này kích hoạt booking */
  invoiceId: number | null;
  /** Đã nhận tiền nhưng booking không được kích hoạt: cần hoàn tiền thủ công */
  refundRequired: boolean;
  createdAt: string;
}

export type PaymentStatus = 'PENDING' | 'SUCCESS' | 'FAILED' | 'REFUNDED';

/** Thông tin xuất hóa đơn, khách sửa được khi hóa đơn còn DRAFT */
export interface InvoiceBilling {
  name: string;
  company: string | null;
  taxCode: string | null;
  address: string | null;
  email: string;
  phone: string | null;
  note: string | null;
}

/** GET /invoices/:id, GET /invoices/me */
export interface Invoice {
  id: number;
  invoiceNo: string;
  bookingId: number;
  status: InvoiceStatus;
  /** Tổng phải trả: tiền thuê + cọc */
  amount: number;
  rentAmount: number;
  depositAmount: number;
  createdAt: string;
  /** null khi còn là bản nháp */
  issuedAt: string | null;
  paidAt: string | null;
  /** Hạn thanh toán (hạn giữ chỗ), chỉ có khi DRAFT / UNPAID */
  dueAt: string | null;
  billing: InvoiceBilling;
  booking: Pick<Booking, 'id' | 'building' | 'floor' | 'room' | 'seat'>;
}

/** DRAFT: bản nháp; UNPAID: đã chốt, chưa trả; VOID: đã hủy khi chưa trả; PAID: đã thu; REFUND_DUE: booking đã hủy, chưa hoàn tiền; REFUNDED: đã hoàn tiền */
export type InvoiceStatus = 'DRAFT' | 'UNPAID' | 'VOID' | 'PAID' | 'REFUND_DUE' | 'REFUNDED';

/** Một dòng trong GET /invoices (Admin, Manager): chỉ hóa đơn đã thu tiền */
export interface StaffInvoice extends Pick<Invoice, 'id' | 'invoiceNo' | 'amount' | 'rentAmount' | 'depositAmount' | 'booking'> {
  issuedAt: string;
  status: 'PAID' | 'REFUND_DUE' | 'REFUNDED';
  user: Booking['user'];
}

/** GET /invoices; totals tính trên mọi hóa đơn khớp bộ lọc, không chỉ trang đang xem */
export interface StaffInvoiceList extends Paginated<StaffInvoice> {
  totals: { amount: number; rentAmount: number; depositAmount: number };
}

/** GET /buildings/:id/tenants: khách đang thuê hoặc đang giữ chỗ trong tòa */
export interface Tenant {
  userId: number;
  email: string;
  fullName: string;
  phone: string | null;
  /** Booking đang thuê (ACTIVE) */
  activeBookings: number;
  /** Booking đang giữ chỗ / chờ thanh toán */
  pendingBookings: number;
  /** Vd. "Open Space A / A-01, Phòng họp (nguyên phòng)" */
  places: string;
  firstStartAt: string;
  lastEndAt: string;
}

/** GET /users/:id (Admin): kèm 20 booking gần nhất */
export interface UserDetail extends User {
  bookingCount: number;
  recentBookings: Booking[];
}

/** GET /dashboard/summary */
export interface DashboardSummary {
  from: string;
  to: string;
  buildingIds: number[] | 'ALL';
  seats: {
    total: number;
    occupiedNow: number;
    /** 0..1 */
    occupancyRateNow: number;
    /** Ghế-ngày đã bán / ghế-ngày có thể bán trong khoảng, 0..1 */
    occupancyRateInRange: number;
  };
  /** collected / refunded là tiền thuê, không tính cọc; deposits = cọc thu kèm */
  revenue: { collected: number; refunded: number; deposits: number; paymentCount: number };
  /** Booking tạo trong khoảng, theo trạng thái hiện tại */
  bookingsByStatus: Record<string, number>;
  activeBookingsNow: number;
  tenantsNow: number;
  pendingRefunds: number;
}

/** GET /dashboard/revenue */
export interface RevenueReport {
  from: string;
  to: string;
  groupBy: 'day' | 'month';
  total: number;
  /** period: YYYY-MM hoặc YYYY-MM-DD theo giờ Việt Nam; kỳ không có doanh thu = 0 */
  points: Array<{ period: string; collected: number; paymentCount: number }>;
}

/** GET /dashboard/expiring */
export interface ExpiringReport {
  days: number;
  items: Array<{
    bookingId: number;
    endAt: string;
    bookingType: BookingType;
    totalAmount: number;
    user: { id: number; email: string; fullName: string; phone: string | null };
    building: { id: number; name: string };
    room: { id: number; name: string };
    seatCode: string | null;
    renewalBookingId: number | null;
    reminderSent: boolean;
  }>;
}
