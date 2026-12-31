import { api } from './client';
import type { QueryParams, RequestBody } from './schema-helpers';
import { API_URL } from './config';
import type { Booking, Invoice, Paginated, Payment, Quote } from './types';

export type BookingRequest = RequestBody<'/bookings', 'post'>;
export type MyBookingsQuery = QueryParams<'/bookings/me', 'get'>;
export type MyBookingsFilter = NonNullable<MyBookingsQuery['filter']>;

/** POST /bookings/quote: tính tiền, không giữ chỗ */
export function quote(body: BookingRequest, signal?: AbortSignal): Promise<Quote> {
  return api<Quote>('/bookings/quote', { method: 'POST', body, signal });
}

/** POST /bookings: tạo booking HOLD (chỉ vai trò User) */
export function createBooking(body: BookingRequest): Promise<Booking> {
  return api<Booking>('/bookings', { method: 'POST', body });
}

/** GET /bookings/me */
export function listMyBookings(query: Partial<MyBookingsQuery>, signal?: AbortSignal): Promise<Paginated<Booking>> {
  return api<Paginated<Booking>>('/bookings/me', { query: { ...query }, signal });
}

/** GET /bookings/:id (chủ booking, Admin, Manager của tòa) */
export function getBooking(id: number, signal?: AbortSignal): Promise<Booking> {
  return api<Booking>(`/bookings/${id}`, { signal });
}

/** POST /bookings/:id/cancel */
export function cancelBooking(id: number, reason?: string): Promise<Booking> {
  return api<Booking>(`/bookings/${id}/cancel`, { method: 'POST', body: reason ? { reason } : {} });
}

/** POST /bookings/:id/payments: tạo lượt thanh toán, trả link cổng thanh toán */
export function startPayment(id: number): Promise<Payment> {
  return api<Payment>(`/bookings/${id}/payments`, { method: 'POST', body: {} });
}

/** Link cổng thanh toán thành URL đầy đủ (cổng MOCK trả đường dẫn tương đối /api/...). */
export function checkoutHref(checkoutUrl: string): string {
  return new URL(checkoutUrl, new URL(API_URL).origin).toString();
}

/** GET /bookings/:id/payments: các lần thanh toán, mới nhất trước */
export function listPayments(id: number, signal?: AbortSignal): Promise<Payment[]> {
  return api<Payment[]>(`/bookings/${id}/payments`, { signal });
}

/** GET /invoices/:id */
export function getInvoice(id: number, signal?: AbortSignal): Promise<Invoice> {
  return api<Invoice>(`/invoices/${id}`, { signal });
}

export type MyInvoicesQuery = QueryParams<'/invoices/me', 'get'>;
export type InvoiceBillingBody = RequestBody<'/invoices/{id}/billing', 'put'>;

/** GET /invoices/me: hóa đơn của khách, mới nhất trước */
export function listMyInvoices(query: Partial<MyInvoicesQuery>, signal?: AbortSignal): Promise<Paginated<Invoice>> {
  return api<Paginated<Invoice>>('/invoices/me', { query: { ...query }, signal });
}

/** PUT /invoices/:id/billing: sửa bản nháp */
export function updateInvoiceBilling(id: number, body: InvoiceBillingBody): Promise<Invoice> {
  return api<Invoice>(`/invoices/${id}/billing`, { method: 'PUT', body });
}

/** POST /invoices/:id/finalize: chốt bản nháp, gửi email */
export function finalizeInvoice(id: number): Promise<Invoice> {
  return api<Invoice>(`/invoices/${id}/finalize`, { method: 'POST', body: {} });
}

/** POST /invoices/:id/reopen: đưa hóa đơn chưa trả về bản nháp */
export function reopenInvoice(id: number): Promise<Invoice> {
  return api<Invoice>(`/invoices/${id}/reopen`, { method: 'POST', body: {} });
}

export type RenewRequest = RequestBody<'/bookings/{id}/renew', 'post'>;

/** POST /bookings/:id/renew: tạo booking HOLD nối tiếp, thanh toán như booking thường */
export function renewBooking(id: number, body: RenewRequest): Promise<Booking> {
  return api<Booking>(`/bookings/${id}/renew`, { method: 'POST', body });
}
