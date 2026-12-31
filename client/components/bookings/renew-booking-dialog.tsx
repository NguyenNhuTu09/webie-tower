'use client';

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Button, Dialog, Field, Input, PriceTag, Select, Skeleton, useToast } from '@/components/ui';
import { ApiError, bookingsApi, catalogApi, errorMessage, type Booking, type PeriodUnit } from '@/lib/api';
import { renewalRequest, UNIT_NAMES } from '@/lib/booking';
import { formatDate, PERIOD_LABELS, perPeriod } from '@/lib/format';
import { MAX_PERIOD_COUNT, PERIOD_UNITS, sellableUnits } from '@/lib/period';
import { queryKeys } from '@/lib/query-keys';

/**
 * Gia hạn booking đang thuê: chọn kỳ, xem báo giá (POST /bookings/quote cho đoạn nối tiếp),
 * rồi POST /bookings/:id/renew tạo booking giữ chỗ mới và chuyển sang trang thanh toán của nó.
 */
export function RenewBookingDialog({ booking, open, onClose }: { booking: Booking; open: boolean; onClose: () => void }) {
  const [periodUnit, setPeriodUnit] = useState<PeriodUnit>(booking.periodUnit);
  const [periodCount, setPeriodCount] = useState(booking.periodCount);
  const router = useRouter();
  const toast = useToast();
  const queryClient = useQueryClient();

  // Đơn vị đang bán của ghế / phòng, để không cho chọn đơn vị không có giá
  const room = useQuery({
    queryKey: queryKeys.rooms.detail(booking.room.id),
    queryFn: ({ signal }) => catalogApi.getRoom(booking.room.id, signal),
    enabled: open,
  });
  const seat = booking.seat ? room.data?.seats.find((s) => s.id === booking.seat!.id) : undefined;
  const prices = booking.seat ? seat?.prices : room.data?.prices;
  const sellable = prices ? sellableUnits(prices) : [];
  const units = sellable.length ? sellable : PERIOD_UNITS;

  const request = renewalRequest(booking, periodUnit, periodCount);
  const quote = useQuery({
    queryKey: queryKeys.bookings.quote(request),
    queryFn: ({ signal }) => bookingsApi.quote(request, signal),
    enabled: open,
    placeholderData: keepPreviousData,
    retry: false,
  });

  const renew = useMutation({
    mutationFn: () => bookingsApi.renewBooking(booking.id, { periodUnit, periodCount }),
    onSuccess: (created) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.bookings.all });
      void queryClient.invalidateQueries({ queryKey: queryKeys.invoices.all });
      void queryClient.invalidateQueries({ queryKey: ['rooms'] });
      toast.success(`Đã tạo booking gia hạn #${created.id}. Thanh toán để giữ chỗ.`);
      onClose();
      router.push(`/my/bookings/${created.id}`);
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const quoteError = quote.error instanceof ApiError ? quote.error.message : quote.isError ? errorMessage(quote.error) : null;
  const unavailable = quote.data && !quote.data.available;

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={`Gia hạn booking #${booking.id}`}
      description={`Nối tiếp ngay sau ngày kết thúc hiện tại, cùng ${booking.seat ? `ghế ${booking.seat.code}` : 'phòng'}. Giá theo bảng giá hiện tại.`}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={renew.isPending}>
            Để sau
          </Button>
          <Button
            loading={renew.isPending}
            disabled={!quote.data || !!unavailable || quote.isError || quote.isFetching}
            onClick={() => renew.mutate()}
          >
            Giữ chỗ gia hạn
          </Button>
        </>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Thuê theo">
          {(props) => (
            <Select
              {...props}
              value={periodUnit}
              onChange={(event) => {
                const unit = event.target.value as PeriodUnit;
                setPeriodUnit(unit);
                setPeriodCount((count) => Math.min(count, MAX_PERIOD_COUNT[unit]));
              }}
            >
              {units.map((unit) => (
                <option key={unit} value={unit}>
                  {UNIT_NAMES[unit]}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label={`Số ${PERIOD_LABELS[periodUnit]}`}>
          {(props) => (
            <Input
              {...props}
              type="number"
              min={1}
              max={MAX_PERIOD_COUNT[periodUnit]}
              value={periodCount}
              onChange={(event) => {
                const value = Number(event.target.value);
                if (Number.isInteger(value) && value >= 1) setPeriodCount(Math.min(value, MAX_PERIOD_COUNT[periodUnit]));
              }}
            />
          )}
        </Field>
      </div>

      <div className="mt-5 rounded-card border border-line bg-subtle px-4 py-3 text-sm" aria-live="polite">
        {quoteError ? (
          <p className="text-danger">{quoteError}</p>
        ) : !quote.data ? (
          <Skeleton className="h-12 w-full" />
        ) : (
          <div className="space-y-1">
            <p className="text-muted">
              Từ <strong className="text-ink">{formatDate(quote.data.startAt)}</strong> đến hết{' '}
              <strong className="text-ink">{formatDate(quote.data.lastDay)}</strong>
            </p>
            <p className="text-muted">
              Đơn giá <PriceTag amount={quote.data.unitPrice} className="text-ink" />
              {perPeriod(periodUnit)}
            </p>
            <div className="flex items-end justify-between pt-1">
              <span className="text-muted">Tổng tiền</span>
              <PriceTag amount={quote.data.totalAmount} className="font-display text-xl text-ink" />
            </div>
            {unavailable && (
              <p className="text-danger">
                Chỗ đã được giữ hoặc đặt cho đoạn này. Nếu bạn đã tạo gia hạn, hãy thanh toán nó trong tab Chờ thanh toán.
              </p>
            )}
          </div>
        )}
      </div>
    </Dialog>
  );
}
