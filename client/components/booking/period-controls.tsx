'use client';

import { Card, CardBody, DateInput, Field, Input, Select } from '@/components/ui';
import type { PeriodUnit } from '@/lib/api';
import { UNIT_NAMES } from '@/lib/booking';
import { formatDate, PERIOD_LABELS } from '@/lib/format';
import { MAX_PERIOD_COUNT, PERIOD_UNITS, todayVn } from '@/lib/period';
import type { BookingSelection } from './booking-panel';

/** Ngày bắt đầu, đơn vị thuê và số kỳ; kèm khoảng ngày thực tế khi đã có. */
export function PeriodControls({
  selection,
  units,
  onChange,
  range,
  className,
}: {
  selection: Pick<BookingSelection, 'startDate' | 'periodUnit' | 'periodCount'>;
  /** Đơn vị đang bán; rỗng thì hiện mọi đơn vị theo ngày trở lên */
  units: PeriodUnit[];
  onChange: (changes: Partial<BookingSelection>) => void;
  /** Ngày đầu (ISO) và ngày cuối (YYYY-MM-DD) của kỳ đang chọn */
  range: { startAt: string; lastDay: string } | null;
  className?: string;
}) {
  return (
    <Card className={className}>
      <CardBody className="grid gap-4 sm:grid-cols-[1fr_1fr_8rem] lg:grid-cols-[14rem_14rem_8rem_1fr] lg:items-end">
        <Field label="Ngày bắt đầu">
          {(props) => <DateInput {...props} min={todayVn()} value={selection.startDate} onValueChange={(startDate) => onChange({ startDate })} />}
        </Field>
        <Field label="Thuê theo">
          {(props) => (
            <Select
              {...props}
              value={selection.periodUnit}
              onChange={(event) => {
                const unit = event.target.value as PeriodUnit;
                onChange({ periodUnit: unit, periodCount: Math.min(selection.periodCount, MAX_PERIOD_COUNT[unit]) });
              }}
            >
              {(units.length ? units : PERIOD_UNITS).map((unit) => (
                <option key={unit} value={unit}>
                  {UNIT_NAMES[unit]}
                </option>
              ))}
            </Select>
          )}
        </Field>
        {selection.periodUnit === 'HOUR' ? (
          <p className="text-sm text-muted sm:col-span-1 lg:col-span-2 lg:pb-2.5">
            Mở cửa 08:00–12:00 và 13:00–21:00. Chọn phòng trên sơ đồ rồi chọn khung giờ.
          </p>
        ) : (
          <>
            <Field label={`Số ${PERIOD_LABELS[selection.periodUnit]}`}>
              {(props) => (
                <Input
                  {...props}
                  type="number"
                  min={1}
                  max={MAX_PERIOD_COUNT[selection.periodUnit]}
                  value={selection.periodCount}
                  onChange={(event) => {
                    const value = Number(event.target.value);
                    if (Number.isInteger(value) && value >= 1) onChange({ periodCount: Math.min(value, MAX_PERIOD_COUNT[selection.periodUnit]) });
                  }}
                />
              )}
            </Field>
            <p className="text-sm text-muted sm:col-span-3 lg:col-span-1 lg:pb-2.5">
              {range ? (
                <>
                  Từ <strong className="text-ink">{formatDate(range.startAt)}</strong> đến hết{' '}
                  <strong className="text-ink">{formatLastDay(range.lastDay)}</strong>
                </>
              ) : (
                ' '
              )}
            </p>
          </>
        )}
      </CardBody>
    </Card>
  );
}

/** "2027-01-09" (ngày cuối, giờ Việt Nam) -> "09/01/2027" */
function formatLastDay(isoDate: string): string {
  const [y, m, d] = isoDate.split('-');
  return `${d}/${m}/${y}`;
}
