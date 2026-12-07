/**
 * Quy tắc "booking đang chiếm chỗ" viết bằng SQL, dùng chung cho mọi truy vấn
 * đếm chỗ trống và kiểm tra trùng lịch (xem doc kế hoạch, mục Quy tắc nghiệp vụ):
 * booking ACTIVE, hoặc HOLD / PENDING_PAYMENT mà thời gian giữ chỗ chưa hết.
 * Booking giữ chỗ đã quá hạn coi như trống, kể cả khi job dọn dẹp chưa kịp chạy.
 */
export function occupyingBookingSql(alias: string): string {
  return `(${alias}.status = 'ACTIVE' OR (${alias}.status IN ('HOLD', 'PENDING_PAYMENT') AND ${alias}.hold_expires_at > ?))`;
}

/**
 * Điều kiện "ghế `seatAlias` còn trống tại thời điểm `now`": ghế đang mở bán,
 * phòng đang hoạt động, không có booking nào chiếm chính ghế đó hoặc cả phòng.
 * Cần 3 tham số, tạo bằng seatFreeNowParams(now).
 */
export function seatFreeNowSql(seatAlias: string, roomAlias: string): string {
  return `(${seatAlias}.status = 'AVAILABLE' AND ${roomAlias}.status = 'ACTIVE' AND NOT EXISTS (
    SELECT 1 FROM bookings ob
    WHERE ob.room_id = ${seatAlias}.room_id
      AND (ob.seat_id = ${seatAlias}.id OR ob.seat_id IS NULL)
      AND ob.start_at <= ? AND ob.end_at > ?
      AND ${occupyingBookingSql('ob')}
  ))`;
}

export function seatFreeNowParams(now: Date): Date[] {
  return [now, now, now];
}
