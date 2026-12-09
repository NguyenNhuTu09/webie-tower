import { describe, expect, it } from 'vitest';
import { resolveCloudName } from './media';

describe('resolveCloudName', () => {
  it('dùng cloud mặc định khi biến trống hoặc là giá trị giữ chỗ', () => {
    for (const value of [undefined, '', '  ', 'none', 'NONE', 'null', 'undefined', '-', '"dozs7ggs4"']) {
      expect(resolveCloudName(value)).toBe('dozs7ggs4');
    }
  });

  it('giữ tên cloud hợp lệ', () => {
    expect(resolveCloudName('my-cloud_1')).toBe('my-cloud_1');
    expect(resolveCloudName(' other ')).toBe('other');
  });
});
