import { describe, expect, it } from 'vitest';
import { addDaysIso, estimateTotal, lowestPrice, sellableUnits, todayVn } from './period';
import { seatSlotState } from './status';

const prices = { hour: null, day: 100000, week: 500000, month: null, year: null };

describe('period', () => {
  it('hôm nay theo giờ Việt Nam', () => {
    expect(todayVn(new Date('2026-12-07T17:30:00Z'))).toBe('2026-12-08');
    expect(todayVn(new Date('2026-12-07T16:59:00Z'))).toBe('2026-12-07');
  });

  it('cộng ngày qua cuối tháng', () => {
    expect(addDaysIso('2026-12-30', 3)).toBe('2027-01-02');
  });

  it('ước tính giá và đơn vị không bán', () => {
    expect(estimateTotal(prices, 'WEEK', 3)).toBe(1500000);
    expect(estimateTotal(prices, 'MONTH', 1)).toBeNull();
    expect(sellableUnits(prices)).toEqual(['DAY', 'WEEK']);
    expect(lowestPrice([prices, { ...prices, day: 80000 }], 'DAY')).toBe(80000);
    expect(lowestPrice([prices], 'YEAR')).toBeNull();
  });
});

describe('seatSlotState', () => {
  it('ưu tiên trạng thái bị chiếm, rồi tới ghế / phòng không mở bán', () => {
    expect(seatSlotState({ status: 'AVAILABLE', occupancy: 'FREE' }, true)).toBe('AVAILABLE');
    expect(seatSlotState({ status: 'AVAILABLE', occupancy: 'HELD' }, true)).toBe('HELD');
    expect(seatSlotState({ status: 'AVAILABLE', occupancy: 'BOOKED' }, true)).toBe('BOOKED');
    expect(seatSlotState({ status: 'MAINTENANCE', occupancy: 'FREE' }, true)).toBe('UNAVAILABLE');
    expect(seatSlotState({ status: 'AVAILABLE', occupancy: 'FREE' }, false)).toBe('UNAVAILABLE');
  });
});
