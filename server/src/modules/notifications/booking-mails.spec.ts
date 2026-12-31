import {
  confirmationMail,
  invoiceMail,
  lastDayText,
  periodText,
  renewalReminderMail,
} from './booking-mails.js';
import { affected } from './notifications.service.js';

const data = {
  bookingId: 7,
  email: 'a@example.com',
  fullName: 'An <script>',
  buildingName: 'Webie Tower',
  roomName: 'Open Space A',
  seatCode: 'A-01',
  startAt: new Date('2026-11-30T17:00:00Z'),
  endAt: new Date('2026-12-31T17:00:00Z'),
  totalAmount: 1_800_000,
  depositAmount: 0,
  invoiceNo: 'INV-2026-000007',
  invoiceUrl: 'http://localhost:3000/invoices/3',
  billingName: 'An <script>',
  billingEmail: 'a@example.com',
  dueAt: new Date('2026-11-30T03:10:00Z'),
};

describe('booking mails', () => {
  it('writes hourly bookings as one day with start and end time', () => {
    expect(periodText(new Date('2026-12-16T02:00:00Z'), new Date('2026-12-16T04:00:00Z'))).toBe('16/12/2026, 09:00–11:00');
    expect(periodText(data.startAt, data.endAt)).toBe('01/12/2026 – 31/12/2026');
  });

  it('shows the last day used in Vietnam time', () => {
    expect(lastDayText(data.endAt)).toBe('31/12/2026');
  });

  it('writes the confirmation with escaped user input', () => {
    const mail = confirmationMail(data);
    const html = String(mail.html);
    expect(mail.subject).toContain('#7');
    expect(html).toContain('01/12/2026 – 31/12/2026');
    expect(html).toContain('INV-2026-000007');
    expect(html).toContain('ghế A-01');
    expect(html).not.toContain('<script>');
  });

  it('lists the deposit only when there is one', () => {
    expect(String(confirmationMail(data).html)).not.toContain('Tiền cọc');
    const html = String(confirmationMail({ ...data, depositAmount: 1_800_000 }).html);
    expect(html).toMatch(/Tiền cọc: 1\.800\.000 ₫/);
  });

  it('sends the unpaid invoice to the billing email with amount and due time', () => {
    const mail = invoiceMail({ ...data, billingEmail: 'ketoan@example.com', depositAmount: 200_000 });
    const html = String(mail.html);
    expect(mail.to.address).toBe('ketoan@example.com');
    expect(html).toContain('2.000.000 ₫');
    expect(html).toContain('10:10 ngày 30/11/2026');
    expect(html).toContain('href="http://localhost:3000/invoices/3"');
    expect(html).not.toContain('<script>');
  });

  it('copies the confirmation to a different billing email only', () => {
    expect(confirmationMail(data)).not.toHaveProperty('cc');
    expect(confirmationMail({ ...data, billingEmail: 'ketoan@example.com' })).toHaveProperty('cc', 'ketoan@example.com');
  });

  it('names the end date in the reminder subject', () => {
    expect(renewalReminderMail({ ...data, seatCode: null }).subject).toContain(
      '31/12/2026',
    );
  });
});

describe('affected', () => {
  it('reads affectedRows from mysql2 results', () => {
    expect(affected({ affectedRows: 3 })).toBe(3);
    expect(affected([[], { affectedRows: 2 }])).toBe(2);
    expect(affected(undefined)).toBe(0);
  });
});
