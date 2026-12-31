'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/components/auth/auth-provider';
import { Button, buttonClass, Card, CardBody, CardHeader, PriceTag, useToast } from '@/components/ui';
import { ApiError, bookingsApi, type PeriodUnit, type Prices, type RoomDetail } from '@/lib/api';
import { cn } from '@/lib/cn';
import { formatVnd, PERIOD_LABELS } from '@/lib/format';
import { blockLabel } from '@/lib/hours';
import { estimateTotal, hourlyTier, PERIOD_UNITS, priceFor } from '@/lib/period';
import { queryKeys } from '@/lib/query-keys';

export type BookingMode = 'seat' | 'room';

/** Lựa chọn đặt chỗ đang xem (giữ trên URL ở trang phòng và trang sơ đồ tầng). */
export interface BookingSelection {
  startDate: string;
  periodUnit: PeriodUnit;
  periodCount: number;
  mode: BookingMode;
  seatId: number | null;
  /** Giờ bắt đầu khi thuê theo giờ (periodCount = số giờ liền nhau) */
  startHour?: number | null;
}

/**
 * Bảng đặt chỗ bên phải: giá theo kỳ, tạm tính, báo giá chính thức (khách đã đăng nhập), cọc và nút Giữ chỗ.
 * Giữ chỗ xong chuyển sang trang booking để thanh toán.
 */
export function BookingPanel({
  room,
  selection,
  seatCode,
  prices,
  wholeRoomAvailable,
  checking,
  title,
  children,
  variant = 'card',
}: {
  room: Pick<RoomDetail, 'id' | 'isWholeRentable'>;
  selection: BookingSelection;
  seatCode: string | null;
  prices: Prices | null;
  wholeRoomAvailable: boolean;
  checking: boolean;
  /** Tiêu đề thẻ; mặc định theo ghế / nguyên phòng đang chọn */
  title?: string;
  /** Chèn trên bảng giá, vd. lưới chọn giờ */
  children?: React.ReactNode;
  /**
   * card: thẻ đầy đủ có bảng giá các kỳ (trang phòng).
   * plain: chỉ khối tạm tính + nút, để đặt trong cột bên phải của trang tầng (giá các kỳ đã hiện ở thẻ "Đang chọn").
   */
  variant?: 'card' | 'plain';
}) {
  const { status, user } = useAuth();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();
  const toast = useToast();
  const queryClient = useQueryClient();
  const isRoom = selection.mode === 'room';
  const total = prices ? estimateTotal(prices, selection.periodUnit, selection.periodCount) : null;
  const isHour = selection.periodUnit === 'HOUR';
  const startHour = isHour ? (selection.startHour ?? null) : null;
  const ready =
    !checking && prices !== null && total !== null && (!isHour || startHour !== null) && (isRoom ? wholeRoomAvailable : seatCode !== null);
  const isTenant = status === 'authenticated' && user?.role === 'USER';

  const request: bookingsApi.BookingRequest | null = ready
    ? {
        bookingType: isRoom ? 'ROOM' : 'SEAT',
        roomId: room.id,
        ...(isRoom ? {} : { seatId: selection.seatId ?? undefined }),
        startDate: selection.startDate,
        periodUnit: selection.periodUnit,
        periodCount: selection.periodCount,
        ...(startHour !== null && { startHour }),
      }
    : null;

  // Giá chính thức do backend tính, kèm tiền cọc (khách chưa đăng nhập cũng xem được để biết cọc bao nhiêu).
  const quote = useQuery({
    queryKey: queryKeys.bookings.quote(request ?? ({} as bookingsApi.BookingRequest)),
    queryFn: ({ signal }) => bookingsApi.quote(request!, signal),
    enabled: (isTenant || status === 'anonymous') && request !== null,
    staleTime: 0,
  });

  const create = useMutation({
    mutationFn: (body: bookingsApi.BookingRequest) => bookingsApi.createBooking(body),
    onSuccess: (booking) => {
      void queryClient.invalidateQueries({ queryKey: ['rooms'] });
      void queryClient.invalidateQueries({ queryKey: queryKeys.bookings.all });
      void queryClient.invalidateQueries({ queryKey: queryKeys.invoices.all });
      toast.success('Đã giữ chỗ. Vui lòng thanh toán trước khi hết hạn giữ chỗ.');
      router.push(`/my/bookings/${booking.id}`);
    },
    onError: (error) => {
      toast.error(error.message);
      // Chỗ vừa bị người khác lấy: tải lại sơ đồ để thấy ngay.
      if (error instanceof ApiError && error.status === 409) void queryClient.invalidateQueries({ queryKey: ['rooms'] });
    },
  });
  const officialTotal = quote.data?.available ? quote.data.payableAmount : null;
  const deposit = quote.data?.available ? quote.data.depositAmount : 0;
  const quoteUnavailable = quote.data !== undefined && !quote.data.available;

  let action: React.ReactNode;
  if (status === 'anonymous') {
    const next = `${pathname}?${searchParams}`;
    action = (
      <Link href={`/login?next=${encodeURIComponent(next)}`} className={buttonClass({ size: 'lg', className: 'w-full' })}>
        Đăng nhập để đặt chỗ
      </Link>
    );
  } else if (user && user.role !== 'USER') {
    action = <p className="text-sm text-muted">Tài khoản quản lý không đặt chỗ. Dùng tài khoản khách thuê để đặt.</p>;
  } else {
    action = (
      <div className="space-y-2">
        {quoteUnavailable && <p className="text-sm text-amber-deep">Chỗ này vừa có người đặt. Chọn chỗ hoặc kỳ thuê khác.</p>}
        {quote.isError && <p className="text-sm text-danger">{quote.error.message}</p>}
        <Button
          size="lg"
          className="w-full"
          disabled={!request || quoteUnavailable || quote.isError || create.isPending}
          loading={create.isPending}
          onClick={() => request && create.mutate(request)}
        >
          {officialTotal !== null ? `Giữ chỗ · ${formatVnd(officialTotal)}` : 'Giữ chỗ'}
        </Button>
        <p className="text-xs text-muted">Chỗ được giữ trong ít phút để bạn thanh toán. Tối đa 3 chỗ đang giữ cùng lúc.</p>
      </div>
    );
  }

  const roomBusyNote =
    isRoom && !checking && !wholeRoomAvailable ? (
      <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-deep">
        {isHour ? 'Khoảng giờ này đã có người đặt. Chọn giờ khác.' : 'Phòng đã có người đặt trong kỳ này. Thử đổi ngày hoặc thuê từng ghế.'}
      </p>
    ) : null;

  const tier = hourlyTier(selection.periodUnit, selection.periodCount);
  const discountNote =
    tier && total !== null ? (
      <div className="mt-2 flex items-baseline justify-between gap-3 text-sm">
        <span className="text-muted">Giá {tier.label}</span>
        <span className="font-semibold text-teal">−{Math.round(tier.discount * 100)}%</span>
      </div>
    ) : null;

  if (variant === 'plain') {
    const unitPrice = prices ? priceFor(prices, selection.periodUnit) : null;
    return (
      <div className="space-y-4">
        {children}
        {roomBusyNote}
        {prices && (
          <div className="rounded-card bg-white p-5 ring-1 ring-ink/[0.06]">
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="text-muted">Đơn giá</span>
              <span className="text-right font-semibold text-ink tabular-nums">
                {unitPrice === null
                  ? `Không bán theo ${PERIOD_LABELS[selection.periodUnit]}`
                  : `${formatVnd(unitPrice)} × ${selection.periodCount} ${PERIOD_LABELS[selection.periodUnit]}`}
              </span>
            </div>
            {startHour !== null && (
              <div className="mt-2 flex items-baseline justify-between gap-3 text-sm">
                <span className="text-muted">Khung giờ</span>
                <span className="font-semibold text-ink">{blockLabel({ start: startHour, count: selection.periodCount })}</span>
              </div>
            )}
            {discountNote}
            {deposit > 0 && (
              <div className="mt-2 flex items-baseline justify-between gap-3 text-sm">
                <span className="text-muted">Tiền cọc (hoàn lại)</span>
                <PriceTag amount={deposit} />
              </div>
            )}
            <div className="mt-4 flex items-end justify-between gap-3 border-t border-line pt-4">
              <span className="text-muted">{deposit > 0 ? 'Cần thanh toán' : 'Tạm tính'}</span>
              {total === null ? (
                <span className="text-sm text-muted">—</span>
              ) : (
                <PriceTag amount={officialTotal ?? total + deposit} className="font-display text-3xl font-semibold" />
              )}
            </div>
          </div>
        )}
        <div className={cn(!ready && status !== 'anonymous' && 'opacity-80')}>{action}</div>
      </div>
    );
  }

  return (
    <Card className="h-fit lg:sticky lg:top-24">
      <CardHeader title={title ?? (isRoom ? 'Thuê nguyên phòng' : seatCode ? `Ghế ${seatCode}` : 'Chọn một ghế trống')} />
      <CardBody className="space-y-5">
        {children}
        {roomBusyNote}
        {!isRoom && !seatCode && <p className="text-sm text-muted">Bấm vào một ô màu xanh trên sơ đồ để xem giá.</p>}

        {prices && (
          <dl className="divide-y divide-line rounded-control border border-line text-sm">
            {(isHour ? (['HOUR', ...PERIOD_UNITS.filter((u) => priceFor(prices, u) !== null)] as PeriodUnit[]) : prices.hour !== null ? (['HOUR', ...PERIOD_UNITS] as PeriodUnit[]) : PERIOD_UNITS).map((unit) => (
              <div key={unit} className={cn('flex items-center justify-between px-3 py-2', unit === selection.periodUnit && 'bg-amber-50')}>
                <dt className="text-muted">Theo {PERIOD_LABELS[unit]}</dt>
                <dd>
                  <PriceTag amount={priceFor(prices, unit)} />
                </dd>
              </div>
            ))}
          </dl>
        )}

        {prices && (
          <div className="flex items-end justify-between gap-3 border-t border-line pt-4">
            <span className="text-sm text-muted">
              Tạm tính ({selection.periodCount} {PERIOD_LABELS[selection.periodUnit]}
              {startHour !== null && `, ${blockLabel({ start: startHour, count: selection.periodCount })}`})
            </span>
            {total === null ? (
              <span className="text-sm text-muted">Không bán theo {PERIOD_LABELS[selection.periodUnit]}</span>
            ) : (
              <PriceTag amount={total} className="font-display text-xl" />
            )}
          </div>
        )}
        {discountNote}
        {deposit > 0 && (
          <div className="flex items-end justify-between gap-3 text-sm">
            <span className="text-muted">
              Tiền cọc
              <span className="block text-xs">Trả cùng tiền thuê, hoàn lại khi kết thúc hợp đồng</span>
            </span>
            <PriceTag amount={deposit} />
          </div>
        )}

        <div className={cn(!ready && status !== 'anonymous' && 'opacity-80')}>{action}</div>
        {room.isWholeRentable && !isRoom && <p className="text-xs text-muted">Phòng này cũng cho thuê nguyên phòng.</p>}
      </CardBody>
    </Card>
  );
}
