'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { PriceTag, StatusBadge, Table, TBody, TD, TH, THead, TR } from '@/components/ui';
import type { Booking } from '@/lib/api';
import { bookingRange, bookingStatusView } from '@/lib/booking';
import { formatPeriod } from '@/lib/format';
import { PlaceCell } from '@/components/bookings/place-cell';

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
              <TH>Chỗ</TH>
              {showTenant && <TH>Khách</TH>}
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
                  <TD className="max-w-xs">
                    <Link href={href(b.id)} onClick={(e) => e.stopPropagation()} className="block hover:[&_p:first-child]:underline">
                      <PlaceCell booking={b} />
                    </Link>
                  </TD>
                  {showTenant && (
                    <TD>
                      <span className="block font-medium text-ink">{b.user.fullName}</span>
                      <span className="block text-xs text-muted">{b.user.email}</span>
                    </TD>
                  )}
                  <TD className="whitespace-nowrap">
                    <span className="block tabular-nums">
                      {range.text}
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
              <Link href={href(b.id)} className="block rounded-card bg-white p-4 shadow-card ring-1 ring-ink/[0.04]">
                <div className="flex items-start justify-between gap-3">
                  <PlaceCell booking={b} />
                  <StatusBadge status={bookingStatusView(b)} />
                </div>
                <div className="mt-3 flex items-end justify-between gap-2 border-t border-line pt-3 text-sm">
                  <span className="text-muted">
                    {showTenant && <span className="block text-ink">{b.user.fullName}</span>}
                    {range.text}
                  </span>
                  <PriceTag amount={b.totalAmount} className="font-semibold" />
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    </>
  );
}
