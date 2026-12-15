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
 * Các phòng gộp liên quan tới phòng `roomExpr` (biểu thức SQL: tên cột hoặc `?`):
 * phòng con của nó nếu nó là hội trường, và các hội trường chứa nó.
 * Booking ở một phòng liên quan chiếm cả phòng này, bất kể ghế nào.
 * Mỗi `?` trong roomExpr cần 2 tham số (dùng hai lần).
 */
export function linkedRoomsSql(roomExpr: string): string {
  return `(SELECT rc.part_room_id FROM room_combines rc WHERE rc.hall_room_id = ${roomExpr}
           UNION SELECT rc.hall_room_id FROM room_combines rc WHERE rc.part_room_id = ${roomExpr})`;
}

/**
 * Booking `alias` chiếm phòng `roomExpr` (và ghế `seatExpr` nếu có): cùng phòng và cùng ghế,
 * hoặc thuê nguyên phòng, hoặc nằm ở một phòng gộp liên quan.
 * Với `?`: roomExpr cần 3 tham số (phòng, phòng, phòng), seatExpr 1.
 */
export function occupiesSql(alias: string, roomExpr: string, seatExpr: string | null): string {
  const seat = seatExpr === null ? '' : ` AND (${alias}.seat_id = ${seatExpr} OR ${alias}.seat_id IS NULL)`;
  return `((${alias}.room_id = ${roomExpr}${seat}) OR ${alias}.room_id IN ${linkedRoomsSql(roomExpr)})`;
}

/**
 * Điều kiện "ghế `seatAlias` còn trống tại thời điểm `now`": ghế đang mở bán,
 * phòng đang hoạt động, không có booking nào chiếm chính ghế đó, cả phòng hoặc phòng gộp liên quan.
 * Cần 3 tham số, tạo bằng seatFreeNowParams(now).
 */
export function seatFreeNowSql(seatAlias: string, roomAlias: string): string {
  return `(${seatAlias}.status = 'AVAILABLE' AND ${roomAlias}.status = 'ACTIVE' AND NOT EXISTS (
    SELECT 1 FROM bookings ob
    WHERE ${occupiesSql('ob', `${seatAlias}.room_id`, `${seatAlias}.id`)}
      AND ob.start_at <= ? AND ob.end_at > ?
      AND ${occupyingBookingSql('ob')}
  ))`;
}

export function seatFreeNowParams(now: Date): Date[] {
  return [now, now, now];
}

/**
 * Điều kiện "nguyên phòng `roomAlias` đang trống": phòng hoạt động và không có booking nào
 * (ghế lẻ, nguyên phòng hoặc ở phòng gộp liên quan) chiếm tại `now`. Cần 3 tham số như seatFreeNowParams.
 */
export function roomFreeNowSql(roomAlias: string): string {
  return `(${roomAlias}.status = 'ACTIVE' AND NOT EXISTS (
    SELECT 1 FROM bookings ob
    WHERE ${occupiesSql('ob', `${roomAlias}.id`, null)}
      AND ob.start_at <= ? AND ob.end_at > ?
      AND ${occupyingBookingSql('ob')}
  ))`;
}
