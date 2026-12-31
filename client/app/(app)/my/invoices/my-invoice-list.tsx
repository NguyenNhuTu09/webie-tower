'use client';

import { keepPreviousData, useQueries, useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { HoldCountdown } from '@/components/bookings/hold-countdown';
import { PlaceCell } from '@/components/bookings/place-cell';
import { buttonClass, EmptyState, ErrorState, Pagination, PriceTag, Skeleton, StatusBadge, Table, Tabs, TBody, TD, TH, THead, TR } from '@/components/ui';
import { bookingsApi, errorMessage, type Invoice, type InvoiceStatus } from '@/lib/api';
import { formatDateTime } from '@/lib/format';
import { queryKeys } from '@/lib/query-keys';
import { MY_INVOICE_STATUS, statusView } from '@/lib/status';

type FilterValue = 'all' | InvoiceStatus;

const FILTERS: Array<{ value: FilterValue; label: string; empty: string }> = [
  { value: 'all', label: 'Tất cả', empty: 'Bạn chưa có hóa đơn nào.' },
  { value: 'DRAFT', label: 'Bản nháp', empty: 'Không có bản nháp nào.' },
  { value: 'UNPAID', label: 'Chưa thanh toán', empty: 'Không có hóa đơn nào chờ thanh toán.' },
  { value: 'PAID', label: 'Đã thanh toán', empty: 'Chưa có hóa đơn nào đã thanh toán.' },
];
const LIMIT = 10;

export function MyInvoiceList() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const current = FILTERS.find((f) => f.value === searchParams.get('status')) ?? FILTERS[0];
  const page = Math.max(1, Number(searchParams.get('page')) || 1);

  const toQuery = (value: FilterValue, p: number, limit: number) => ({ status: value === 'all' ? undefined : value, page: p, limit });
  const query = toQuery(current.value, page, LIMIT);
  const { data, isPending, isError, error, refetch } = useQuery({
    queryKey: queryKeys.invoices.mine(query),
    queryFn: ({ signal }) => bookingsApi.listMyInvoices(query, signal),
    placeholderData: keepPreviousData,
  });
  // Số hóa đơn mỗi tab: truy vấn limit 1, chỉ lấy total.
  const counts = useQueries({
    queries: FILTERS.map((f) => {
      const q = toQuery(f.value, 1, 1);
      return { queryKey: queryKeys.invoices.mine(q), queryFn: ({ signal }: { signal: AbortSignal }) => bookingsApi.listMyInvoices(q, signal) };
    }),
  });

  function go(status: FilterValue, p = 1) {
    const params = new URLSearchParams();
    if (status !== 'all') params.set('status', status);
    if (p > 1) params.set('page', String(p));
    const search = params.toString();
    router.replace(search ? `${pathname}?${search}` : pathname, { scroll: false });
  }

  return (
    <div className="space-y-4">
      <Tabs value={current.value} onChange={(value) => go(value)} items={FILTERS.map(({ value, label }, i) => ({ value, label, count: counts[i].data?.total }))} />
      {isPending ? (
        <Skeleton className="h-64 w-full rounded-card" />
      ) : isError ? (
        <ErrorState message={errorMessage(error)} onRetry={() => refetch()} />
      ) : data.items.length === 0 ? (
        <EmptyState
          title={current.empty}
          description="Hóa đơn nháp được tạo ngay khi bạn giữ chỗ."
          action={
            <Link href="/buildings" className={buttonClass({ size: 'sm' })}>
              Tìm chỗ
            </Link>
          }
        />
      ) : (
        <>
          <div className="hidden md:block">
            <Table>
              <THead>
                <tr>
                  <TH>Hóa đơn</TH>
                  <TH>Chỗ</TH>
                  <TH>Trạng thái</TH>
                  <TH className="text-right">Số tiền</TH>
                </tr>
              </THead>
              <TBody>
                {data.items.map((invoice) => (
                  <TR key={invoice.id} className="cursor-pointer" onClick={() => router.push(`/invoices/${invoice.id}`)}>
                    <TD className="whitespace-nowrap">
                      <Link href={`/invoices/${invoice.id}`} onClick={(e) => e.stopPropagation()} className="block font-medium text-navy hover:underline">
                        {invoice.invoiceNo}
                      </Link>
                      <span className="block text-xs text-muted">{formatDateTime(invoice.issuedAt ?? invoice.createdAt)}</span>
                    </TD>
                    <TD className="max-w-sm">
                      <PlaceCell booking={invoice.booking} />
                    </TD>
                    <TD>
                      <StatusCell invoice={invoice} onExpire={() => refetch()} />
                    </TD>
                    <TD className="text-right">
                      <PriceTag amount={invoice.amount} />
                    </TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          </div>
          <ul className="space-y-3 md:hidden">
            {data.items.map((invoice) => (
              <li key={invoice.id}>
                <Link href={`/invoices/${invoice.id}`} className="block rounded-card bg-white p-4 shadow-card ring-1 ring-ink/[0.04]">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-medium text-navy">{invoice.invoiceNo}</p>
                      <p className="text-xs text-muted">{formatDateTime(invoice.issuedAt ?? invoice.createdAt)}</p>
                    </div>
                    <StatusCell invoice={invoice} onExpire={() => refetch()} />
                  </div>
                  <div className="mt-3">
                    <PlaceCell booking={invoice.booking} />
                  </div>
                  <div className="mt-3 border-t border-line pt-3 text-right">
                    <PriceTag amount={invoice.amount} className="font-semibold" />
                  </div>
                </Link>
              </li>
            ))}
          </ul>
          {data.total > data.limit && <Pagination page={data.page} limit={data.limit} total={data.total} onPageChange={(p) => go(current.value, p)} />}
        </>
      )}
    </div>
  );
}

function StatusCell({ invoice, onExpire }: { invoice: Invoice; onExpire: () => void }) {
  return (
    <span className="inline-flex flex-col items-start gap-1">
      <StatusBadge status={statusView(MY_INVOICE_STATUS, invoice.status)} />
      {invoice.dueAt && (
        <span className="text-xs text-muted">
          Còn <HoldCountdown holdExpiresAt={invoice.dueAt} onExpire={onExpire} />
        </span>
      )}
    </span>
  );
}
