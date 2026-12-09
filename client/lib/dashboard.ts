import { addDaysIso, todayVn } from './period';

export type RangePreset = 'month' | 'last-month' | '30d' | 'year';

export const RANGE_PRESETS: Array<{ value: RangePreset; label: string }> = [
  { value: 'month', label: 'Tháng này' },
  { value: 'last-month', label: 'Tháng trước' },
  { value: '30d', label: '30 ngày qua' },
  { value: 'year', label: 'Năm nay' },
];

function lastDayOfMonth(year: number, month: number): string {
  // month: 1..12. Ngày 0 của tháng sau là ngày cuối tháng này.
  const day = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

/** Khoảng ngày (YYYY-MM-DD, giờ Việt Nam, tính cả hai đầu) cho từng mốc chọn nhanh. */
export function presetRange(preset: RangePreset, today: string = todayVn()): { from: string; to: string } {
  const [y, m] = today.split('-').map(Number);
  switch (preset) {
    case 'month':
      return { from: `${today.slice(0, 7)}-01`, to: today };
    case 'last-month': {
      const py = m === 1 ? y - 1 : y;
      const pm = m === 1 ? 12 : m - 1;
      return { from: `${py}-${String(pm).padStart(2, '0')}-01`, to: lastDayOfMonth(py, pm) };
    }
    case '30d':
      return { from: addDaysIso(today, -29), to: today };
    case 'year':
      return { from: `${y}-01-01`, to: today };
  }
}

/** Biểu đồ: theo ngày khi khoảng ngắn (≤ 62 ngày), theo tháng khi dài hơn. */
export function revenueGrouping(preset: RangePreset): 'day' | 'month' {
  return preset === 'year' ? 'month' : 'day';
}

/** 0.4567 -> "45,7%" */
export function formatPercent(rate: number): string {
  return `${(rate * 100).toLocaleString('vi-VN', { maximumFractionDigits: 1 })}%`;
}

/** Nhãn trục tiền gọn: 2500000 -> "2,5 tr", 1200000000 -> "1,2 tỷ", 800000 -> "800 k" */
export function compactVnd(amount: number): string {
  const fmt = (n: number) => n.toLocaleString('vi-VN', { maximumFractionDigits: 1 });
  if (amount >= 1e9) return `${fmt(amount / 1e9)} tỷ`;
  if (amount >= 1e6) return `${fmt(amount / 1e6)} tr`;
  if (amount >= 1e3) return `${fmt(amount / 1e3)} k`;
  return String(amount);
}

/** "2026-03" -> "T3", "2026-03-07" -> "7/3" */
export function periodLabel(period: string): string {
  const [, m, d] = period.split('-').map(Number);
  return d ? `${d}/${m}` : `T${m}`;
}

/** "2026-03" -> "Tháng 3/2026", "2026-03-07" -> "07/03/2026" */
export function periodLongLabel(period: string): string {
  const [y, m, d] = period.split('-');
  return d ? `${d}/${m}/${y}` : `Tháng ${Number(m)}/${y}`;
}

/** Số ngày còn lại tới endAt (endAt là 00:00 ngày sau ngày cuối, giờ Việt Nam), tối thiểu 0. */
export function daysLeft(endAt: string, now: Date = new Date()): number {
  return Math.max(0, Math.ceil((new Date(endAt).getTime() - now.getTime()) / 86_400_000));
}
