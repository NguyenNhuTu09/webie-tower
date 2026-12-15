import { TZDate } from '@date-fns/tz';
import { format } from 'date-fns';
import type { PeriodUnit } from './api/types';

/** Múi giờ backend dùng để tính ngày thuê. */
export const VN_TZ = 'Asia/Ho_Chi_Minh';

const vnd = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 });

/** 1500000 -> "1.500.000 ₫" */
export function formatVnd(amount: number): string {
  return vnd.format(amount);
}

/** Ngày theo giờ Việt Nam, vd. "08/12/2026". Nhận chuỗi ISO (UTC) từ backend hoặc Date. */
export function formatDate(value: string | Date): string {
  return format(new TZDate(new Date(value).getTime(), VN_TZ), 'dd/MM/yyyy');
}

/** Ngày giờ theo giờ Việt Nam, vd. "08/12/2026 15:30". */
export function formatDateTime(value: string | Date): string {
  return format(new TZDate(new Date(value).getTime(), VN_TZ), 'dd/MM/yyyy HH:mm');
}

export type { PeriodUnit };

export const PERIOD_LABELS: Record<PeriodUnit, string> = {
  HOUR: 'giờ',
  DAY: 'ngày',
  WEEK: 'tuần',
  MONTH: 'tháng',
  YEAR: 'năm',
};

/** ('MONTH', 3) -> "3 tháng" */
export function formatPeriod(unit: PeriodUnit, count = 1): string {
  return `${count} ${PERIOD_LABELS[unit]}`;
}

/** Đơn vị giá: "/ngày", "/tháng"... */
export function perPeriod(unit: PeriodUnit): string {
  return `/${PERIOD_LABELS[unit]}`;
}
