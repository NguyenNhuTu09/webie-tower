import { linkedRoomsSql, occupiesSql, roomFreeNowSql, seatFreeNowParams, seatFreeNowSql } from './occupancy.sql.js';

const placeholders = (sql: string) => (sql.match(/\?/g) ?? []).length;

describe('occupancy SQL', () => {
  it('linked rooms look both ways through room_combines', () => {
    const sql = linkedRoomsSql('r.id');
    expect(sql).toContain('rc.hall_room_id = r.id');
    expect(sql).toContain('rc.part_room_id = r.id');
  });

  it('occupiesSql needs 3 params for a bound room and 1 more for a bound seat', () => {
    expect(placeholders(occupiesSql('ob', '?', null))).toBe(3);
    expect(placeholders(occupiesSql('ob', '?', '?'))).toBe(4);
    expect(placeholders(occupiesSql('ob', 's.room_id', 's.id'))).toBe(0);
  });

  it('seat / room "free now" conditions match seatFreeNowParams', () => {
    const n = seatFreeNowParams(new Date()).length;
    expect(placeholders(seatFreeNowSql('s', 'r'))).toBe(n);
    expect(placeholders(roomFreeNowSql('r'))).toBe(n);
    expect(seatFreeNowSql('s', 'r')).toContain('room_combines');
    expect(roomFreeNowSql('r')).toContain('room_combines');
  });
});
