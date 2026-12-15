import { describe, expect, it } from 'vitest';
import { AppException } from '../../common/app-exception.js';
import type { FloorPlan } from '../../common/plan.js';
import { importFloorPlanSchema } from './floor-plan.schemas.js';
import { nextPlan } from './floor-plan.service.js';

const current: FloorPlan = {
  image: '/webie-tower/floor_F03.webp',
  width: 2000,
  height: 1250,
  labels: [{ title: 'Lễ tân', subtitle: null, point: [1, 2] }],
};

const parse = (input: unknown) => importFloorPlanSchema.parse(input);

describe('nextPlan', () => {
  it('giữ nguyên ảnh và nhãn khi file chỉ có toạ độ phòng/ghế', () => {
    expect(nextPlan(current, parse({ units: [] }))).toBe(current);
  });

  it('thay ảnh, giữ kích thước và nhãn cũ khi không gửi', () => {
    expect(nextPlan(current, parse({ image: 'webie-tower/floor-3' }))).toEqual({ ...current, image: 'webie-tower/floor-3' });
  });

  it('đổi nhãn từ định dạng Blender (t, s, pt)', () => {
    const plan = nextPlan(current, parse({ labels: [{ t: 'WC', s: '  ', pt: [5, 6] }] }));
    expect(plan?.labels).toEqual([{ title: 'WC', subtitle: null, point: [5, 6] }]);
    expect(plan?.image).toBe(current.image);
  });

  it('tầng chưa có ảnh: dùng kích thước mặc định 2000 × 1250', () => {
    expect(nextPlan(null, parse({ image: '/a.webp' }))).toEqual({ image: '/a.webp', width: 2000, height: 1250, labels: [] });
  });

  it('tầng chưa có ảnh mà không gửi image thì báo PLAN_IMAGE_REQUIRED', () => {
    expect(() => nextPlan(null, parse({ units: [] }))).toThrow(AppException);
  });
});

describe('importFloorPlanSchema', () => {
  it('nhận file Blender, bỏ qua trường thừa', () => {
    const parsed = parse({
      floor: 'F07',
      cam: 'iso',
      units: [{ id: 'F07_MEETING_01', type: 'MEETING', capacity: 10, area_m2: 25.6, poly: [[0, 0], [1, 0], [1, 1]] }],
      seats: [],
    });
    expect(parsed.units[0]).toEqual({ id: 'F07_MEETING_01', poly: [[0, 0], [1, 0], [1, 1]] });
  });

  it('từ chối ảnh là URL không phải https hoặc đường dẫn //host', () => {
    expect(importFloorPlanSchema.safeParse({ image: 'http://x.com/a.png' }).success).toBe(false);
    expect(importFloorPlanSchema.safeParse({ image: '//x.com/a.png' }).success).toBe(false);
    expect(importFloorPlanSchema.safeParse({ image: 'https://x.com/a.png' }).success).toBe(true);
  });

  it('từ chối vùng phòng ít hơn 3 điểm', () => {
    expect(importFloorPlanSchema.safeParse({ units: [{ id: 'A', poly: [[0, 0], [1, 1]] }] }).success).toBe(false);
  });
});
