import { rentalTotal } from './period';

/**
 * Bảng giá Webie Tower 2026 (theo "Bảng giá Webie Tower: đánh giá và đề xuất", 17/12/2026).
 * Đơn vị: đồng, chưa gồm VAT 10%. Giá các chỗ đặt trực tuyến (hot desk ngày/tháng, văn phòng, phòng họp, hội trường)
 * nằm trong database và phải khớp bảng này: đổi giá thì sửa cả ở trang quản trị (hoặc migration) lẫn ở đây.
 */

export const VAT_NOTE = 'Giá bằng đồng, chưa gồm VAT 10%.';

export interface PackageRow {
  name: string;
  price: number;
  /** Đơn vị hiển thị sau giá, vd. "/ngày" */
  per: string;
  note: string;
  /** Đặt được trên web (chọn ghế trên sơ đồ tầng 2–3) hay đăng ký ở lễ tân */
  online: boolean;
}

/** Coworking tầng 2–3. */
export const COWORKING: PackageRow[] = [
  { name: 'Hot desk nửa ngày', price: 90_000, per: '/lượt', note: 'Tối đa 4 giờ', online: false },
  { name: 'Hot desk ngày', price: 150_000, per: '/ngày', note: 'Chọn ghế trên sơ đồ, dùng cả ngày', online: true },
  { name: 'Gói 10 ngày', price: 1_200_000, per: '/gói', note: 'Dùng trong 30 ngày, cho người đi làm không đều', online: false },
  { name: 'Hot desk tháng', price: 2_500_000, per: '/tháng', note: 'Gồm chỗ xe máy, locker, 2 giờ phòng họp', online: true },
  { name: 'Dedicated desk, hợp đồng 6 tháng', price: 3_200_000, per: '/tháng', note: 'Bàn cố định, tủ khoá, 4 giờ phòng họp', online: false },
  { name: 'Dedicated desk, hợp đồng 12 tháng', price: 2_900_000, per: '/tháng', note: 'Bàn cố định, tủ khoá, 4 giờ phòng họp', online: false },
];

export interface OfficeRow {
  name: string;
  floor: number;
  areaM2: number;
  seats: string;
  /** Giá tháng khi ký hợp đồng 6 tháng */
  month6: number;
  /** Giá tháng khi ký hợp đồng 12 tháng */
  month12: number;
  /** Giá theo chỗ, đã tính sẵn để hiển thị */
  perSeat: string;
}

/** Văn phòng riêng tầng 4–6 (lễ tân làm hợp đồng, nhận cọc). */
export const OFFICES: OfficeRow[] = [
  { name: 'VP 4.01', floor: 4, areaM2: 25.6, seats: '6–8 chỗ', month6: 26_000_000, month12: 24_000_000, perSeat: '3,0–4,3 tr' },
  { name: 'VP 4.02', floor: 4, areaM2: 12.3, seats: '4 chỗ', month6: 14_000_000, month12: 13_000_000, perSeat: '3,3–3,5 tr' },
  { name: 'VP 4.03', floor: 4, areaM2: 13, seats: '4 chỗ', month6: 14_500_000, month12: 13_500_000, perSeat: '3,4–3,6 tr' },
  { name: 'Trọn tầng F05 / F06', floor: 5, areaM2: 70, seats: '12 chỗ', month6: 46_000_000, month12: 42_000_000, perSeat: '3,5–3,8 tr' },
];

export interface MeetingRow {
  name: string;
  capacity: number;
  hour: number;
  /** Buổi 4 giờ và ngày 8 giờ; null = không bán theo buổi */
  session: number | null;
  day: number | null;
  note?: string;
}

const meeting = (name: string, capacity: number, hour: number, note?: string, blocks = true): MeetingRow => ({
  name,
  capacity,
  hour,
  session: blocks ? rentalTotal('HOUR', hour, 4) : null,
  day: blocks ? rentalTotal('HOUR', hour, 8) : null,
  note,
});

/** Phòng họp và hội trường tầng 1 và 7 (đặt trực tuyến theo giờ). Giá buổi/ngày tính đúng như lúc đặt. */
export const MEETINGS: MeetingRow[] = [
  meeting('Box họp 2 người', 2, 80_000, 'Tầng 1, cạnh sảnh', false),
  meeting('Phòng họp Nhỏ', 4, 150_000, 'Tầng 7'),
  meeting('Phòng họp Vừa', 6, 220_000, 'Tầng 7'),
  meeting('Phòng họp Lớn', 10, 350_000, 'Tầng 7, có màn hình'),
  meeting('Hội trường', 40, 900_000, 'Gộp cả tầng 7, tối thiểu 2 giờ'),
];

export const MEETING_NOTES = [
  'Đặt từ 4 giờ liền giảm 15% (giá buổi), từ 8 giờ giảm 25% (giá ngày). Giảm tự động khi đặt trên web.',
  'Hội trường: tea break thêm 60.000 ₫/khách; sau 18:00 và Chủ nhật cộng 20%, lễ tân báo khi xác nhận sự kiện.',
  'Thành viên thuê tháng giảm 20% phòng họp khi đặt qua lễ tân.',
];

export interface VirtualOfficePlan {
  name: string;
  price: number;
  includes: string[];
  highlight?: boolean;
}

/** Văn phòng ảo, trả trước tối thiểu 6 tháng. */
export const VIRTUAL_OFFICE: VirtualOfficePlan[] = [
  { name: 'Cơ bản', price: 450_000, includes: ['Địa chỉ đăng ký kinh doanh', 'Nhận thư và bưu phẩm'] },
  {
    name: 'Tiêu chuẩn',
    price: 690_000,
    includes: ['Mọi thứ của gói Cơ bản', 'Báo thư qua Zalo', 'Tên công ty ở sảnh', '4 giờ phòng họp mỗi tháng'],
    highlight: true,
  },
  { name: 'Plus', price: 1_190_000, includes: ['Mọi thứ của gói Tiêu chuẩn', '4 ngày hot desk mỗi tháng', '8 giờ phòng họp mỗi tháng'] },
];

export const VIRTUAL_OFFICE_TERMS = 'Trả trước tối thiểu 6 tháng. Trả trước 12 tháng tặng 1 tháng.';

/** Chính sách đi kèm bảng giá. */
export const PRICE_POLICIES = [
  'Cọc 1 tháng cho văn phòng và dedicated desk; 2 tháng cho văn phòng trọn tầng. Cọc hoàn lại khi kết thúc hợp đồng.',
  'Hợp đồng 12 tháng cam kết tăng giá không quá 5% khi gia hạn.',
  'Khách đặt trực tuyến được huỷ miễn phí trước 24 giờ.',
];

/** Giá thấp nhất của từng nhóm, cho các dòng "từ ...". */
export const FROM_PRICE = {
  coworking: COWORKING[0].price,
  office: Math.min(...OFFICES.map((o) => o.month12)),
  meeting: Math.min(...MEETINGS.map((m) => m.hour)),
  virtualOffice: VIRTUAL_OFFICE[0].price,
};
