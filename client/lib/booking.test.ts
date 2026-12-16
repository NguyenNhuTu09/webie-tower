import { describe, expect, it } from 'vitest';
import { bookingPlace, bookingRange, placeCode, bookingStatusView, canRenew, canSelfCancel, formatCountdown, holdSecondsLeft, renewalRequest } from './booking';

describe('booking helpers', () => {
  it('khoảng ngày theo giờ VN, ngày cuối tính cả', () => {
    // 10/12 -> hết 09/01 (endAt = 00:00 VN ngày 10/01)
    expect(bookingRange({ startAt: '2026-12-09T17:00:00.000Z', endAt: '2027-01-09T17:00:00.000Z' })).toEqual({
      first: '10/12/2026',
      last: '09/01/2027',
      text: '10/12/2026 – 09/01/2027',
    });
  });

  it('mã ngắn: mã ghế hoặc chữ đầu tên phòng', () => {
    expect(placeCode({ room: { id: 1, name: 'Hot desk A' }, seat: { id: 2, code: '2-10' } })).toBe('2-10');
    expect(placeCode({ room: { id: 1, name: 'Phòng họp Lớn' }, seat: null })).toBe('PL');
    expect(placeCode({ room: { id: 1, name: 'Hội trường tầng 7' }, seat: null })).toBe('H7');
  });

  it('thuê theo giờ hiện ngày và khung giờ', () => {
    // 08:00–10:00 VN ngày 17/12
    expect(bookingRange({ startAt: '2026-12-17T01:00:00.000Z', endAt: '2026-12-17T03:00:00.000Z', periodUnit: 'HOUR' }).text).toBe('17/12/2026, 08:00–10:00');
  });

  it('giữ chỗ quá hạn hiện hết hạn và không hủy được', () => {
    expect(bookingStatusView({ status: 'HOLD', holdExpired: true }).label).toBe('Hết hạn giữ chỗ');
    expect(canSelfCancel({ status: 'HOLD', holdExpired: true })).toBe(false);
    expect(canSelfCancel({ status: 'PENDING_PAYMENT', holdExpired: false })).toBe(true);
    expect(canSelfCancel({ status: 'ACTIVE', holdExpired: false })).toBe(false);
    expect(bookingStatusView({ status: 'ACTIVE', holdExpired: false }).tone).toBe('booked');
  });

  it('nơi thuê', () => {
    const base = { building: { id: 1, name: 'WT' }, floor: { id: 1, name: 'Tầng 1' }, room: { id: 1, name: 'A' } };
    expect(bookingPlace({ ...base, seat: { id: 5, code: 'A-05' } })).toBe('WT · Tầng 1 · A · Ghế A-05');
    expect(bookingPlace({ ...base, seat: null })).toBe('WT · Tầng 1 · A · Nguyên phòng');
  });

  it('đếm ngược', () => {
    expect(holdSecondsLeft('2026-12-08T12:15:00Z', Date.parse('2026-12-08T12:02:26Z'))).toBe(754);
    expect(holdSecondsLeft('2026-12-08T12:00:00Z', Date.parse('2026-12-08T12:02:26Z'))).toBe(0);
    expect(formatCountdown(754)).toBe('12:34');
  });

  it('gia hạn: bắt đầu từ ngày booking cũ kết thúc (giờ VN), giữ ghế', () => {
    const booking = {
      bookingType: 'SEAT' as const,
      room: { id: 1, name: 'A' },
      seat: { id: 5, code: 'A-05' },
      endAt: '2027-01-09T17:00:00.000Z',
    };
    expect(renewalRequest(booking, 'MONTH', 2)).toEqual({
      bookingType: 'SEAT',
      roomId: 1,
      seatId: 5,
      startDate: '2027-01-10',
      periodUnit: 'MONTH',
      periodCount: 2,
    });
    expect(renewalRequest({ ...booking, bookingType: 'ROOM', seat: null }, 'DAY', 1)).not.toHaveProperty('seatId');
    expect(canRenew({ status: 'ACTIVE' })).toBe(true);
    expect(canRenew({ status: 'HOLD' })).toBe(false);
  });
});
