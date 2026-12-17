import { describe, expect, it } from 'vitest';
import { centroid, linesToList, orderPhotos, planImageUrl, svgPoints } from './plan';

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
