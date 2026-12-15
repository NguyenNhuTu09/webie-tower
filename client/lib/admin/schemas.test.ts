import { describe, expect, it } from 'vitest';
import { buildingFormSchema, floorFormSchema, nextFloorNumber, suggestFloorName } from './schemas';

describe('admin schemas', () => {
  const floorExtra = { description: '', isBookable: true, amenities: '' };

  it('tầng: giới hạn số tầng như backend', () => {
    expect(floorFormSchema.safeParse({ floorNumber: -1, name: 'Hầm', ...floorExtra }).success).toBe(true);
    expect(floorFormSchema.safeParse({ floorNumber: -11, name: 'Hầm', ...floorExtra }).success).toBe(false);
    expect(floorFormSchema.safeParse({ floorNumber: 1.5, name: 'A', ...floorExtra }).success).toBe(false);
    expect(floorFormSchema.safeParse({ floorNumber: 2, name: '  ', ...floorExtra }).success).toBe(false);
  });

  it('tầng: tiện ích tối đa 20 dòng, mỗi dòng 120 ký tự', () => {
    const base = { floorNumber: 1, name: 'Tầng 1', description: '', isBookable: false };
    expect(floorFormSchema.safeParse({ ...base, amenities: 'Wifi\n\nLocker' }).success).toBe(true);
    expect(floorFormSchema.safeParse({ ...base, amenities: Array(21).fill('x').join('\n') }).success).toBe(false);
    expect(floorFormSchema.safeParse({ ...base, amenities: 'x'.repeat(121) }).success).toBe(false);
  });

  it('tòa nhà: cắt khoảng trắng, bắt buộc tên và địa chỉ', () => {
    const ok = buildingFormSchema.parse({ name: ' Webie ', address: 'HCM', description: '', status: 'ACTIVE' });
    expect(ok.name).toBe('Webie');
    expect(buildingFormSchema.safeParse({ name: '', address: 'HCM', description: '', status: 'ACTIVE' }).success).toBe(false);
  });

  it('gợi ý tầng', () => {
    expect(suggestFloorName(0)).toBe('Tầng trệt');
    expect(suggestFloorName(-2)).toBe('Tầng hầm 2');
    expect(suggestFloorName(7)).toBe('Tầng 7');
    expect(nextFloorNumber([])).toBe(1);
    expect(nextFloorNumber([-1, 1, 2])).toBe(3);
  });
});
