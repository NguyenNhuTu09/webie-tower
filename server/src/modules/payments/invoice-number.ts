/** INV-2026-000123, theo năm tạo hóa đơn (giờ Việt Nam) và id booking. */
export function invoiceNumber(bookingId: number, at: Date): string {
  const vnYear = new Date(at.getTime() + 7 * 3_600_000).getUTCFullYear();
  return `INV-${vnYear}-${String(bookingId).padStart(6, '0')}`;
}
