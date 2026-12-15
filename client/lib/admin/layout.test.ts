import { describe, expect, it } from 'vitest';
import { addSeat, draftFromRoom, EMPTY_PRICES, layoutIssues, nextSeatCode, removeSeat, resizeGrid, rowLabel, sameLayout, toLayoutBody, updateSeat } from './layout';

const prices = { hour: null, day: 100000, week: null, month: null, year: null };
const room = {
  layout: { rows: 2, cols: 3 },
  seats: [
    { id: 1, roomId: 1, code: 'A-01', posX: 0, posY: 0, rotation: 0, kind: 'DESK' as const, planPoint: null, status: 'AVAILABLE' as const, prices, isFreeNow: true },
    { id: 2, roomId: 1, code: 'A-02', posX: 1, posY: 0, rotation: 0, kind: 'DESK' as const, planPoint: null, status: 'MAINTENANCE' as const, prices, isFreeNow: true },
  ],
};

describe('layout editor', () => {
  it('mã ghế kế tiếp theo kiểu đang dùng', () => {
    expect(nextSeatCode([])).toBe('A-01');
    expect(nextSeatCode(['A-01', 'A-02'])).toBe('A-03');
    expect(nextSeatCode(['B9'])).toBe('B10');
    expect(nextSeatCode(['A-09', 'a-10'])).toBe('a-11');
  });

  it('thêm, sửa, xóa ghế và biết bản nháp đã đổi', () => {
    const base = draftFromRoom(room);
    const { draft, seat } = addSeat(base, 2, 1, prices);
    expect(seat.code).toBe('A-03');
    expect(sameLayout(base, draft)).toBe(false);
    const edited = updateSeat(draft, seat.key, { code: 'VIP-1' });
    expect(toLayoutBody(edited).seats[2]).toMatchObject({ code: 'VIP-1', posX: 2, posY: 1 });
    expect(toLayoutBody(edited).seats[2]).not.toHaveProperty('id');
    expect(sameLayout(base, removeSeat(draft, seat.key))).toBe(true);
  });

  it('không cho thu nhỏ lưới khi còn ghế bên ngoài', () => {
    const base = draftFromRoom(room);
    expect(resizeGrid(base, 1, 1)).toHaveProperty('error');
    expect(resizeGrid(base, 1, 2)).toEqual({ draft: { ...base, rows: 1, cols: 2 } });
    expect(resizeGrid(base, 51, 2)).toHaveProperty('error');
  });

  it('báo trùng mã không phân biệt hoa thường', () => {
    const base = draftFromRoom(room);
    const dup = updateSeat(base, 'seat-2', { code: 'a-01' });
    expect(layoutIssues(dup)).toEqual(['Mã ghế a-01 bị trùng']);
    expect(layoutIssues(updateSeat(base, 'seat-2', { code: 'A 2' }))).toHaveLength(1);
    expect(layoutIssues(base)).toEqual([]);
    expect(EMPTY_PRICES.day).toBeNull();
  });

  it('nhãn hàng', () => {
    expect(rowLabel(0)).toBe('A');
    expect(rowLabel(25)).toBe('Z');
    expect(rowLabel(26)).toBe('AA');
  });
});
