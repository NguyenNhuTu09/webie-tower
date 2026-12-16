'use client';

import { useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis, type TooltipContentProps } from 'recharts';
import type { NameType, ValueType } from 'recharts/types/component/DefaultTooltipContent';
import type { RevenueReport } from '@/lib/api';
import { compactVnd, periodLabel, periodLongLabel } from '@/lib/dashboard';
import { formatVnd } from '@/lib/format';

type Point = RevenueReport['points'][number];

/** Cột doanh thu theo ngày / tháng (một chuỗi, màu navy), di chuột để xem số; có nút xem dạng bảng. */
export function RevenueChart({ report }: { report: RevenueReport }) {
  const [asTable, setAsTable] = useState(false);
  const hasData = report.points.some((p) => p.collected > 0);

  return (
    <div className="space-y-3">
      <div className="flex justify-end">
        <button type="button" className="text-sm font-medium text-teal hover:underline" onClick={() => setAsTable((v) => !v)}>
          {asTable ? 'Xem biểu đồ' : 'Xem dạng bảng'}
        </button>
      </div>
      {asTable ? (
        <div className="max-h-72 overflow-y-auto rounded-card border border-line">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-subtle text-left text-muted">
              <tr>
                <th className="px-4 py-2 font-medium">{report.groupBy === 'month' ? 'Tháng' : 'Ngày'}</th>
                <th className="px-4 py-2 text-right font-medium">Lần thanh toán</th>
                <th className="px-4 py-2 text-right font-medium">Đã thu</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {report.points.map((p) => (
                <tr key={p.period}>
                  <td className="px-4 py-2">{periodLongLabel(p.period)}</td>
                  <td className="px-4 py-2 text-right tabular-nums">{p.paymentCount}</td>
                  <td className="px-4 py-2 text-right tabular-nums">{formatVnd(p.collected)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="relative h-72" role="img" aria-label={`Biểu đồ doanh thu, tổng ${formatVnd(report.total)}`}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={report.points} margin={{ top: 8, right: 4, bottom: 0, left: 0 }} barCategoryGap={report.groupBy === 'month' ? '30%' : '15%'}>
              <CartesianGrid vertical={false} stroke="var(--color-line)" />
              <XAxis
                dataKey="period"
                tickFormatter={periodLabel}
                tickLine={false}
                axisLine={{ stroke: 'var(--color-line)' }}
                tick={{ fill: 'var(--color-muted)', fontSize: 12 }}
                interval="preserveStartEnd"
                minTickGap={12}
              />
              <YAxis
                tickFormatter={compactVnd}
                tickLine={false}
                axisLine={false}
                tick={{ fill: 'var(--color-muted)', fontSize: 12 }}
                width={56}
                allowDecimals={false}
              />
              <Tooltip cursor={{ fill: 'var(--color-navy-50)' }} content={RevenueTooltip} />
              <Bar dataKey="collected" fill="var(--color-navy)" radius={[4, 4, 0, 0]} maxBarSize={40} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
          {!hasData && (
            <p className="pointer-events-none absolute inset-0 grid place-items-center text-sm text-muted">Chưa có khoản thu nào trong khoảng này.</p>
          )}
        </div>
      )}
    </div>
  );
}

function RevenueTooltip({ active, payload }: TooltipContentProps<ValueType, NameType>) {
  if (!active || !payload?.length) return null;
  const point = payload[0].payload as Point;
  return (
    <div className="rounded-control border border-line bg-white px-3 py-2 text-sm shadow-card">
      <p className="text-muted">{periodLongLabel(point.period)}</p>
      <p className="font-semibold text-ink tabular-nums">{formatVnd(point.collected)}</p>
      <p className="text-xs text-muted">{point.paymentCount} lần thanh toán</p>
    </div>
  );
}
