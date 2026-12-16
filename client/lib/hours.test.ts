import { describe, expect, it } from 'vitest';
import { blockFree, blockLabel, pickHour } from './hours';

const all = () => true;

describe('pickHour', () => {
  it('chọn, kéo dài, thu ngắn và bỏ chọn', () => {
    const one = pickHour(null, 9, all);
    expect(one).toEqual({ start: 9, count: 1 });
    const three = pickHour(one, 11, all);
    expect(three).toEqual({ start: 9, count: 3 });
    expect(pickHour(three, 10, all)).toEqual({ start: 9, count: 2 });
    expect(pickHour(three, 8, all)).toEqual({ start: 8, count: 4 });
    expect(pickHour({ start: 9, count: 1 }, 9, all)).toBeNull();
  });

  it('không kéo qua giờ nghỉ trưa hay giờ đã có người', () => {
    expect(pickHour({ start: 10, count: 1 }, 14, all)).toEqual({ start: 14, count: 1 });
    const busy = (h: number) => h !== 15;
    expect(pickHour({ start: 13, count: 1 }, 17, busy)).toEqual({ start: 17, count: 1 });
    expect(pickHour({ start: 13, count: 1 }, 15, busy)).toEqual({ start: 13, count: 1 });
  });

  it('kiểm tra khoảng và nhãn', () => {
    expect(blockFree({ start: 13, count: 8 }, all)).toBe(true);
    expect(blockFree({ start: 11, count: 2 }, all)).toBe(false);
    expect(blockLabel({ start: 8, count: 2 })).toBe('08:00–10:00');
  });
});
