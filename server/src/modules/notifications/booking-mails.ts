import { html } from '@nestjs/mail';

/** Dữ liệu một booking đủ để viết email. */
export interface BookingMailData {
  bookingId: number;
  email: string;
  fullName: string;
  buildingName: string;
  roomName: string;
  seatCode: string | null;
  startAt: Date;
  endAt: Date;
  totalAmount: number;
  /** Tiền cọc trả cùng booking; 0 khi không cọc. */
  depositAmount: number;
  invoiceNo: string | null;
  /** Link xem hóa đơn trong ứng dụng. */
  invoiceUrl: string | null;
  /** Người nhận hóa đơn khách đã điền; mặc định là chính tài khoản. */
  billingName: string;
  billingEmail: string;
  /** Hạn thanh toán (hạn giữ chỗ). */
  dueAt: Date | null;
}

const dateFormat = new Intl.DateTimeFormat('vi-VN', {
  timeZone: 'Asia/Ho_Chi_Minh',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
});
const moneyFormat = new Intl.NumberFormat('vi-VN');

/** Ngày cuối được dùng (kết thúc là 00:00 ngày hôm sau). */
export function lastDayText(endAt: Date): string {
  return dateFormat.format(new Date(endAt.getTime() - 1));
}

const timeFormat = new Intl.DateTimeFormat('vi-VN', {
  timeZone: 'Asia/Ho_Chi_Minh',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

/** Khoảng thời gian thuê: "16/12/2026, 09:00–11:00" khi thuê theo giờ, "01/12/2026 – 31/12/2026" khi thuê theo ngày trở lên. */
export function periodText(startAt: Date, endAt: Date): string {
  const vnHour = (startAt.getUTCHours() + 7) % 24;
  if (vnHour !== 0 || startAt.getUTCMinutes() !== 0) {
    return `${dateFormat.format(startAt)}, ${timeFormat.format(startAt)}–${timeFormat.format(endAt)}`;
  }
  return `${dateFormat.format(startAt)} – ${lastDayText(endAt)}`;
}

export function placeText(data: BookingMailData): string {
  const place = data.seatCode
    ? `ghế ${data.seatCode}, ${data.roomName}`
    : `nguyên phòng ${data.roomName}`;
  return `${place} – ${data.buildingName}`;
}

export function confirmationMail(data: BookingMailData) {
  return {
    to: { name: data.fullName, address: data.email },
    // Khách nhờ gửi hóa đơn tới email khác (vd. kế toán) thì gửi kèm.
    ...(data.billingEmail !== data.email && { cc: data.billingEmail }),
    subject: `Xác nhận đặt chỗ #${data.bookingId} – Webie Tower`,
    html: html`<p>Chào ${data.fullName},</p>
      <p>Booking <b>#${data.bookingId}</b> đã được thanh toán và xác nhận.</p>
      <ul>
        <li>Chỗ: ${placeText(data)}</li>
        <li>Thời gian: ${periodText(data.startAt, data.endAt)}</li>
        <li>Tiền thuê: ${moneyFormat.format(data.totalAmount)} ₫</li>
        ${data.depositAmount > 0
          ? html`<li>Tiền cọc: ${moneyFormat.format(data.depositAmount)} ₫ (hoàn lại khi kết thúc hợp đồng)</li>`
          : ''}
        ${data.invoiceNo ? html`<li>Hóa đơn: ${invoiceRef(data)}</li>` : ''}
      </ul>
      <p>Cảm ơn bạn đã sử dụng Webie Tower.</p>`,
  };
}

function invoiceRef(data: BookingMailData) {
  return data.invoiceUrl ? html`<a href="${data.invoiceUrl}">${data.invoiceNo}</a>` : data.invoiceNo;
}

/** Gửi khi khách chốt bản nháp: hóa đơn chưa thanh toán. */
export function invoiceMail(data: BookingMailData) {
  return {
    to: { name: data.billingName, address: data.billingEmail },
    subject: `Hóa đơn ${data.invoiceNo} chờ thanh toán – Webie Tower`,
    html: html`<p>Chào ${data.billingName},</p>
      <p>Hóa đơn <b>${invoiceRef(data)}</b> cho booking #${data.bookingId} đã được chốt và đang chờ thanh toán.</p>
      <ul>
        <li>Chỗ: ${placeText(data)}</li>
        <li>Thời gian: ${periodText(data.startAt, data.endAt)}</li>
        <li>Số tiền: ${moneyFormat.format(data.totalAmount + data.depositAmount)} ₫</li>
        ${data.dueAt ? html`<li>Thanh toán trước: ${timeFormat.format(data.dueAt)} ngày ${dateFormat.format(data.dueAt)}</li>` : ''}
      </ul>
      <p>Đăng nhập bằng tài khoản đã đặt chỗ để xem, sửa hoặc thanh toán hóa đơn.</p>`,
  };
}

export function renewalReminderMail(data: BookingMailData) {
  const to = lastDayText(data.endAt);
  return {
    to: { name: data.fullName, address: data.email },
    subject: `Booking #${data.bookingId} sắp hết hạn ngày ${to} – Webie Tower`,
    html: html`<p>Chào ${data.fullName},</p>
      <p>
        Booking <b>#${data.bookingId}</b> (${placeText(data)}) sẽ hết hạn sau
        ngày <b>${to}</b>.
      </p>
      <p>
        Nếu muốn tiếp tục sử dụng, bạn hãy gia hạn trong ứng dụng trước ngày này
        để giữ chỗ.
      </p>`,
  };
}
