import { PeriodUnit } from './booking.entity.js';
import {
  addPeriods,
  bookingWindow,
  daysBetween,
  hourlyBlockIssue,
  hourlyWindow,
  isValidDate,
  parseDate,
  periodWindow,
  vnToday,
} from './booking-period.js';

describe('addPeriods', () => {
  const d = (value: string) => parseDate(value);

  it('adds days and weeks across month and year ends', () => {
    expect(addPeriods(d('2026-12-30'), PeriodUnit.DAY, 3)).toEqual(
      d('2027-01-02'),
    );
    expect(addPeriods(d('2026-02-25'), PeriodUnit.WEEK, 1)).toEqual(
      d('2026-03-04'),
    );
  });

  it('clamps to the last day of shorter months', () => {
    expect(addPeriods(d('2027-01-31'), PeriodUnit.MONTH, 1)).toEqual(
      d('2027-02-28'),
    );
    expect(addPeriods(d('2028-01-31'), PeriodUnit.MONTH, 1)).toEqual(
      d('2028-02-29'),
    );
    expect(addPeriods(d('2026-01-31'), PeriodUnit.MONTH, 3)).toEqual(
      d('2026-04-30'),
    );
    expect(addPeriods(d('2028-02-29'), PeriodUnit.YEAR, 1)).toEqual(
      d('2029-02-28'),
    );
  });

  it('counts months from the start date, not one month at a time', () => {
    // 31/01 + 2 tháng = 31/03, không phải 28/03.
    expect(addPeriods(d('2026-01-31'), PeriodUnit.MONTH, 2)).toEqual(
      d('2026-03-31'),
    );
    expect(addPeriods(d('2026-11-15'), PeriodUnit.MONTH, 14)).toEqual(
      d('2028-01-15'),
    );
  });
});

describe('bookingWindow', () => {
  it('starts and ends at midnight Vietnam time, stored as UTC', () => {
    const window = bookingWindow('2026-03-01', PeriodUnit.MONTH, 1);
    expect(window.startAt.toISOString()).toBe('2026-02-28T17:00:00.000Z');
    expect(window.endAt.toISOString()).toBe('2026-03-31T17:00:00.000Z');
    expect(window.lastDay).toBe('2026-03-31');
  });

  it('one day covers exactly that day', () => {
    const window = bookingWindow('2026-12-10', PeriodUnit.DAY, 1);
    expect(window.endAt.getTime() - window.startAt.getTime()).toBe(86_400_000);
    expect(window.lastDay).toBe('2026-12-10');
  });
});

describe('date helpers', () => {
  it('validates calendar dates', () => {
    expect(isValidDate('2028-02-29')).toBe(true);
    expect(isValidDate('2027-02-29')).toBe(false);
    expect(isValidDate('2026-13-01')).toBe(false);
    expect(isValidDate('2026-1-01')).toBe(false);
  });

  it('uses the Vietnam date for today', () => {
    expect(vnToday(new Date('2026-12-08T16:59:59Z'))).toBe('2026-12-08');
    expect(vnToday(new Date('2026-12-08T17:00:00Z'))).toBe('2026-12-09');
    expect(daysBetween('2026-12-31', '2027-01-02')).toBe(2);
  });
});

describe('theo giờ', () => {
  it('hourlyWindow: 09:00–11:00 giờ Việt Nam là 02:00–04:00 UTC', () => {
    const w = hourlyWindow('2026-12-16', 9, 2);
    expect(w.startAt.toISOString()).toBe('2026-12-16T02:00:00.000Z');
    expect(w.endAt.toISOString()).toBe('2026-12-16T04:00:00.000Z');
    expect(w.lastDay).toBe('2026-12-16');
  });

  it('periodWindow chọn đúng cách tính theo đơn vị', () => {
    expect(periodWindow({ startDate: '2026-12-16', startHour: 13, periodUnit: PeriodUnit.HOUR, periodCount: 1 }).startAt.toISOString()).toBe(
      '2026-12-16T06:00:00.000Z',
    );
    expect(periodWindow({ startDate: '2026-12-16', periodUnit: PeriodUnit.DAY, periodCount: 1 }).startAt.toISOString()).toBe(
      '2026-12-15T17:00:00.000Z',
    );
  });

  it('hourlyBlockIssue: trong giờ mở cửa, không vắt qua nghỉ trưa', () => {
    expect(hourlyBlockIssue(8, 4)).toBeNull();
    expect(hourlyBlockIssue(13, 8)).toBeNull();
    expect(hourlyBlockIssue(11, 2)).toMatch(/nghỉ trưa/);
    expect(hourlyBlockIssue(7, 1)).toMatch(/giờ mở cửa/);
    expect(hourlyBlockIssue(20, 2)).toMatch(/giờ mở cửa/);
  });
});
