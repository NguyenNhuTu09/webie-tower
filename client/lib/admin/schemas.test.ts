import { describe, expect, it } from 'vitest';
import { buildingFormSchema, floorFormSchema, nextFloorNumber, suggestFloorName } from './schemas';

describe('admin schemas', () => {
  it('tầng: giới hạn số tầng như backend', () => {
    expect(floorFormSchema.safeParse({ floorNumber: -1, name: 'Hầm' }).success).toBe(true);
    expect(floorFormSchema.safeParse({ floorNumber: -11, name: 'Hầm' }).success).toBe(false);
    expect(floorFormSchema.safeParse({ floorNumber: 1.5, name: 'A' }).success).toBe(false);
    expect(floorFormSchema.safeParse({ floorNumber: 2, name: '  ' }).success).toBe(false);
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
