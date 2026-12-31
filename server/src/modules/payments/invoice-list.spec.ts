import { describe, expect, it } from 'vitest';
import { UserRole } from '../users/user.entity.js';
import { invoiceFilter } from './invoice-list.js';
import { invoiceBillingSchema, staffInvoicesQuerySchema } from './payments.schemas.js';

const query = (input: object = {}) => staffInvoicesQuerySchema.parse(input);
const manager = { id: 7, role: UserRole.MANAGER };
const admin = { id: 1, role: UserRole.ADMIN };

describe('invoiceFilter', () => {
  it('Admin không bị giới hạn tòa', () => {
    expect(invoiceFilter(admin, query())).toEqual({ where: 'i.paid_at IS NOT NULL', params: [] });
  });

  it('Manager luôn bị giới hạn theo tòa của mình, kể cả khi chọn tòa khác', () => {
    expect(invoiceFilter(manager, query())).toEqual({ where: 'i.paid_at IS NOT NULL AND bd.manager_id = ?', params: [7] });
    const filter = invoiceFilter(manager, query({ buildingId: '99' }));
    expect(filter.where).toBe('i.paid_at IS NOT NULL AND bd.manager_id = ? AND bd.id = ?');
    expect(filter.params).toEqual([7, 99]);
  });

  it('khách thuê không xem được danh sách', () => {
    expect(() => invoiceFilter({ id: 3, role: UserRole.USER }, query())).toThrow();
  });

  it('from / to tính cả hai ngày theo giờ Việt Nam', () => {
    const { params } = invoiceFilter(admin, query({ from: '2026-12-01', to: '2026-12-31' }));
    expect(params).toEqual([new Date('2026-11-30T17:00:00Z'), new Date('2026-12-31T17:00:00Z')]);
  });

  it('ký tự đại diện của LIKE trong ô tìm được thoát', () => {
    expect(invoiceFilter(admin, query({ q: '50%_' })).params[0]).toBe('%50\\%\\_%');
  });
});

describe('staffInvoicesQuerySchema', () => {
  it('từ chối from sau to và trạng thái lạ', () => {
    expect(staffInvoicesQuerySchema.safeParse({ from: '2026-12-10', to: '2026-12-01' }).success).toBe(false);
    expect(staffInvoicesQuerySchema.safeParse({ status: 'X' }).success).toBe(false);
  });
});

describe('invoiceBillingSchema', () => {
  const base = { name: 'An', email: 'an@example.com' };
  const company = { ...base, company: 'Công ty A', taxCode: '0312345678', address: '1 Lê Lợi' };

  it('ô để trống thành null', () => {
    expect(invoiceBillingSchema.parse({ ...base, phone: '  ', note: '' })).toEqual({
      ...base, company: null, taxCode: null, address: null, phone: null, note: null,
    });
  });

  it('nhận mã số thuế 10, 12 hoặc 13 số', () => {
    for (const taxCode of ['0312345678', '079200001234', '0312345678-001', '0312345678001']) {
      expect(invoiceBillingSchema.safeParse({ ...company, taxCode }).success).toBe(true);
    }
    expect(invoiceBillingSchema.safeParse({ ...company, taxCode: '12345' }).success).toBe(false);
  });

  it('có tên công ty thì phải có mã số thuế và địa chỉ', () => {
    const result = invoiceBillingSchema.safeParse({ ...base, company: 'Công ty A' });
    expect(result.error?.issues.map((i) => i.path[0])).toEqual(['taxCode', 'address']);
  });
});
