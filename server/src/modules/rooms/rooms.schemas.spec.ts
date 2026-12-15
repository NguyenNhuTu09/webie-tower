import { mergePrices, NO_PRICES } from './room-pricing.js';
import { parseIdList } from './room-combines.js';
import { createRoomSchema, findLayoutIssues, saveLayoutSchema, updateRoomSchema } from './rooms.schemas.js';

describe('findLayoutIssues', () => {
  const seat = (code: string, posX: number, posY: number, id?: number) => ({
    id,
    code,
    posX,
    posY,
  });

  it('accepts a valid grid', () => {
    expect(
      findLayoutIssues({
        rows: 2,
        cols: 2,
        seats: [seat('A-01', 0, 0), seat('A-02', 1, 1, 5)],
      }),
    ).toEqual([]);
  });

  it('rejects seats outside the grid', () => {
    const issues = findLayoutIssues({
      rows: 2,
      cols: 3,
      seats: [seat('A-01', 3, 0), seat('A-02', 0, 2)],
    });
    expect(issues).toHaveLength(2);
  });

  it('rejects two seats in one cell, duplicate codes (case-insensitive) and duplicate ids', () => {
    const issues = findLayoutIssues({
      rows: 3,
      cols: 3,
      seats: [seat('A-01', 0, 0, 1), seat('a-01', 0, 0, 1)],
    });
    expect(issues.map((i) => i.path.at(-1))).toEqual(['posX', 'code', 'id']);
  });

  it('runs inside the request schema', () => {
    const result = saveLayoutSchema.safeParse({
      rows: 1,
      cols: 1,
      seats: [seat('A', 0, 0), seat('B', 0, 0)],
    });
    expect(result.success).toBe(false);
  });
});

describe('mergePrices', () => {
  const current = {
    priceHour: 50,
    priceDay: 100,
    priceWeek: 500,
    priceMonth: null,
    priceYear: null,
  };

  it('keeps levels that were not sent and clears levels sent as null', () => {
    expect(mergePrices(current, { week: null, month: 1800 })).toEqual({
      priceHour: 50,
      priceDay: 100,
      priceWeek: null,
      priceMonth: 1800,
      priceYear: null,
    });
  });

  it('updates the hourly price on its own', () => {
    expect(mergePrices(current, { hour: null }).priceHour).toBeNull();
    expect(mergePrices(current, { hour: 80 }).priceDay).toBe(100);
  });

  it('starts from no prices on create', () => {
    expect(mergePrices(NO_PRICES, { day: 1 })).toEqual({
      ...NO_PRICES,
      priceDay: 1,
    });
  });
});

describe('room combines', () => {
  it('dedupes and sorts part ids', () => {
    expect(createRoomSchema.parse({ name: 'Hội trường', combines: [5, 3, 5] }).combines).toEqual([3, 5]);
    expect(createRoomSchema.parse({ name: 'Phòng' }).combines).toEqual([]);
    expect(updateRoomSchema.safeParse({ combines: [] }).success).toBe(true);
    expect(updateRoomSchema.safeParse({ combines: [0] }).success).toBe(false);
  });

  it('accepts a plan image for the combined layout', () => {
    const planImage = { image: '/webie-tower/floor_F07H.webp', width: 2000, height: 1250 };
    expect(updateRoomSchema.parse({ planImage }).planImage).toEqual(planImage);
  });

  it('parses GROUP_CONCAT id lists', () => {
    expect(parseIdList('3,5,7')).toEqual([3, 5, 7]);
    expect(parseIdList(4)).toEqual([4]);
    expect(parseIdList(null)).toEqual([]);
  });
});
