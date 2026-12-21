import { describe, expect, it } from 'vitest';
import { centroid, linesToList, orderPhotos, planImageUrl, roomBookingHref, svgPoints } from './plan';

describe('plan helpers', () => {
  it('giữ nguyên đường dẫn tĩnh và URL https', () => {
    expect(planImageUrl('/webie-tower/floor_F03.webp')).toBe('/webie-tower/floor_F03.webp');
    expect(planImageUrl('https://x.com/a.webp')).toBe('https://x.com/a.webp');
  });

  it('public_id đi qua Cloudinary', () => {
    expect(planImageUrl('webie-tower/floor-3', 800)).toContain('webie-tower/floor-3');
    expect(planImageUrl('webie-tower/floor-3', 800)).toContain('res.cloudinary.com');
  });

  it('svgPoints và centroid', () => {
    expect(svgPoints([[0, 0], [10, 0], [10, 4]])).toBe('0,0 10,0 10,4');
    expect(centroid([[0, 0], [10, 0], [10, 10], [0, 10]])).toEqual([5, 5]);
  });

  it('linesToList bỏ dòng trống', () => {
    expect(linesToList(' Wifi \n\n Locker ')).toEqual(['Wifi', 'Locker']);
  });
});

describe('orderPhotos', () => {
  const photos = [
    { image: 'a', forHall: false },
    { image: 'hall', forHall: true },
    { image: 'b', forHall: false },
  ];
  it('puts hall photos last for the rooms layout', () => {
    expect(orderPhotos(photos, false).map((p) => p.image)).toEqual(['a', 'b', 'hall']);
  });
  it('puts hall photos first for the hall layout', () => {
    expect(orderPhotos(photos, true).map((p) => p.image)).toEqual(['hall', 'a', 'b']);
  });
});

describe('roomBookingHref', () => {
  const prices = { hour: null, day: 100_000, week: null, month: 1_800_000, year: null };
  const room = { id: 7, floorId: 3, buildingId: 2, isWholeRentable: false, prices, combines: [] as number[] };

  it('mở trang sơ đồ tầng với phòng hoặc ghế chọn sẵn', () => {
    expect(roomBookingHref(room)).toBe('/buildings/2/floors/3?room=7');
    expect(roomBookingHref(room, 41)).toBe('/buildings/2/floors/3?seat=41');
  });

  it('phòng chỉ bán theo giờ mở chế độ giờ, hội trường mở bố trí hội trường', () => {
    const hall = { ...room, isWholeRentable: true, prices: { ...prices, hour: 1_500_000, day: null, month: null }, combines: [4, 5] };
    expect(roomBookingHref(hall)).toBe('/buildings/2/floors/3?unit=HOUR&layout=hall&room=7');
  });
});
