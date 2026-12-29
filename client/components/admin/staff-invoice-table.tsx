'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { PlaceCell } from '@/components/bookings/place-cell';
import { PriceTag, StatusBadge, Table, TBody, TD, TH, THead, TR } from '@/components/ui';
import type { StaffInvoice } from '@/lib/api';
import { formatDateTime, formatVnd } from '@/lib/format';
import { INVOICE_STATUS, statusView } from '@/lib/status';

/** Bảng hóa đơn cho trang quản lý: bảng trên máy tính, thẻ trên điện thoại. Bấm vào mở hóa đơn in được. */
export function StaffInvoiceTable({ invoices }: { invoices: StaffInvoice[] }) {
  const router = useRouter();
  const href = (id: number) => `/invoices/${id}`;

  return (
    <>
      <div className="hidden md:block">
        <Table>
          <THead>
            <tr>
              <TH>Hóa đơn</TH>
              <TH>Khách</TH>
              <TH>Chỗ</TH>
              <TH className="text-right">Số tiền</TH>
              <TH>Tình trạng</TH>
            </tr>
          </THead>
          <TBody>
            {invoices.map((invoice) => (
              <TR key={invoice.id} className="cursor-pointer" onClick={() => router.push(href(invoice.id))}>
                <TD className="whitespace-nowrap">
                  <Link href={href(invoice.id)} onClick={(e) => e.stopPropagation()} className="block font-medium text-navy hover:underline">
                    {invoice.invoiceNo}
                  </Link>
                  <span className="block text-xs text-muted">{formatDateTime(invoice.issuedAt)}</span>
                </TD>
                <TD>
                  <span className="block font-medium text-ink">{invoice.user.fullName}</span>
                  <span className="block text-xs text-muted">{invoice.user.email}</span>
                </TD>
                <TD className="max-w-xs">
                  <PlaceCell booking={invoice.booking} />
                </TD>
                <TD className="whitespace-nowrap text-right">
                  <PriceTag amount={invoice.amount} />
                  {invoice.depositAmount > 0 && <span className="block text-xs text-muted">gồm cọc {formatVnd(invoice.depositAmount)}</span>}
                </TD>
                <TD>
                  <StatusBadge status={statusView(INVOICE_STATUS, invoice.status)} />
                </TD>
              </TR>
            ))}
          </TBody>
        </Table>
      </div>
      <ul className="space-y-3 md:hidden">
        {invoices.map((invoice) => (
          <li key={invoice.id}>
            <Link href={href(invoice.id)} className="block rounded-card bg-white p-4 shadow-card ring-1 ring-ink/[0.04]">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-medium text-navy">{invoice.invoiceNo}</p>
                  <p className="text-xs text-muted">{formatDateTime(invoice.issuedAt)}</p>
                </div>
                <StatusBadge status={statusView(INVOICE_STATUS, invoice.status)} />
              </div>
              <div className="mt-3">
                <PlaceCell booking={invoice.booking} />
              </div>
              <div className="mt-3 flex items-end justify-between gap-2 border-t border-line pt-3 text-sm">
                <span className="min-w-0 truncate text-ink">{invoice.user.fullName}</span>
                <span className="text-right">
                  <PriceTag amount={invoice.amount} className="font-semibold" />
                  {invoice.depositAmount > 0 && <span className="block text-xs text-muted">gồm cọc {formatVnd(invoice.depositAmount)}</span>}
                </span>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
