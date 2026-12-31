import { describe, expect, it } from 'vitest';
import { billingFormSchema } from './invoice';

const base = { name: 'An', company: '', taxCode: '', address: '', email: 'an@example.com', phone: '', note: '' };
const paths = (input: object) => billingFormSchema.safeParse({ ...base, ...input }).error?.issues.map((i) => i.path[0]) ?? [];

describe('billingFormSchema', () => {
  it('cá nhân chỉ cần tên và email', () => {
    expect(paths({})).toEqual([]);
    expect(paths({ name: ' ', email: 'x' })).toEqual(['name', 'email']);
  });

  it('công ty cần mã số thuế hợp lệ và địa chỉ', () => {
    expect(paths({ company: 'A' })).toEqual(['taxCode', 'address']);
    expect(paths({ company: 'A', taxCode: '0312345678-001', address: 'x' })).toEqual([]);
    expect(paths({ taxCode: '123' })).toEqual(['taxCode']);
  });
});
