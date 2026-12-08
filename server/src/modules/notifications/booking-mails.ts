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
  invoiceNo: string | null;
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

export function placeText(data: BookingMailData): string {
  const place = data.seatCode
    ? `ghế ${data.seatCode}, ${data.roomName}`
    : `nguyên phòng ${data.roomName}`;
  return `${place} – ${data.buildingName}`;
}

export function confirmationMail(data: BookingMailData) {
  const from = dateFormat.format(data.startAt);
  const to = lastDayText(data.endAt);
  return {
    to: { name: data.fullName, address: data.email },
    subject: `Xác nhận đặt chỗ #${data.bookingId} – Webie Tower`,
    html: html`<p>Chào ${data.fullName},</p>
      <p>Booking <b>#${data.bookingId}</b> đã được thanh toán và xác nhận.</p>
      <ul>
        <li>Chỗ: ${placeText(data)}</li>
        <li>Thời gian: ${from} – ${to}</li>
        <li>Số tiền: ${moneyFormat.format(data.totalAmount)} ₫</li>
        ${data.invoiceNo ? html`<li>Hóa đơn: ${data.invoiceNo}</li>` : ''}
      </ul>
      <p>Cảm ơn bạn đã sử dụng Webie Tower.</p>`,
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
