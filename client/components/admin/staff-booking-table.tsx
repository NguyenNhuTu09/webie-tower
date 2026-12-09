'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { PriceTag, StatusBadge, Table, TBody, TD, TH, THead, TR } from '@/components/ui';
import type { Booking } from '@/lib/api';
import { bookingRange, bookingStatusView } from '@/lib/booking';
import { formatPeriod } from '@/lib/format';

/** Bảng booking cho trang quản lý: bảng trên máy tính, thẻ trên điện thoại. */
export function StaffBookingTable({ bookings, showTenant = true }: { bookings: Booking[]; showTenant?: boolean }) {
  const router = useRouter();
  const href = (id: number) => `/admin/bookings/${id}`;

  return (
    <>
      <div className="hidden md:block">
        <Table>
          <THead>
            <tr>
              <TH className="w-16">#</TH>
              {showTenant && <TH>Khách</TH>}
              <TH>Chỗ</TH>
              <TH>Thời gian</TH>
              <TH className="text-right">Tổng tiền</TH>
              <TH>Trạng thái</TH>
            </tr>
          </THead>
          <TBody>
            {bookings.map((b) => {
              const range = bookingRange(b);
              return (
                <TR key={b.id} className="cursor-pointer" onClick={() => router.push(href(b.id))}>
                  <TD>
                    <Link href={href(b.id)} className="font-mono text-sm font-semibold text-navy hover:underline" onClick={(e) => e.stopPropagation()}>
                      {b.id}
                    </Link>
                  </TD>
                  {showTenant && (
                    <TD>
                      <span className="block font-medium text-ink">{b.user.fullName}</span>
                      <span className="block text-xs text-muted">{b.user.email}</span>
                    </TD>
                  )}
                  <TD>
                    <span className="block text-ink">
                      {b.room.name} · {b.seat ? `Ghế ${b.seat.code}` : 'Nguyên phòng'}
                    </span>
                    <span className="block text-xs text-muted">
                      {b.building.name} · {b.floor.name}
                    </span>
                  </TD>
                  <TD className="whitespace-nowrap">
                    <span className="block tabular-nums">
                      {range.first} – {range.last}
                    </span>
                    <span className="block text-xs text-muted">{formatPeriod(b.periodUnit, b.periodCount)}</span>
                  </TD>
                  <TD className="text-right">
                    <PriceTag amount={b.totalAmount} />
                  </TD>
                  <TD>
                    <StatusBadge status={bookingStatusView(b)} />
                  </TD>
                </TR>
              );
            })}
          </TBody>
        </Table>
      </div>
      <ul className="space-y-3 md:hidden">
        {bookings.map((b) => {
          const range = bookingRange(b);
          return (
            <li key={b.id}>
              <Link href={href(b.id)} className="block space-y-1 rounded-card border border-line bg-white p-4 shadow-card">
                <div className="flex items-start justify-between gap-2">
                  <span className="font-semibold text-navy">
                    #{b.id} · {b.room.name} · {b.seat ? `Ghế ${b.seat.code}` : 'Nguyên phòng'}
                  </span>
                  <StatusBadge status={bookingStatusView(b)} />
                </div>
                {showTenant && <p className="text-sm text-ink">{b.user.fullName}</p>}
                <p className="text-sm text-muted">
                  {b.building.name} · {range.first} – {range.last}
                </p>
                <PriceTag amount={b.totalAmount} className="text-sm font-medium" />
              </Link>
            </li>
          );
        })}
      </ul>
    </>
  );
}
