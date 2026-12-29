import { describe, expect, it } from 'vitest';
import { UserRole } from '../users/user.entity.js';
import { invoiceFilter } from './invoice-list.js';
import { staffInvoicesQuerySchema } from './payments.schemas.js';

const query = (input: object = {}) => staffInvoicesQuerySchema.parse(input);
const manager = { id: 7, role: UserRole.MANAGER };
const admin = { id: 1, role: UserRole.ADMIN };

describe('invoiceFilter', () => {
  it('Admin không bị giới hạn tòa', () => {
    expect(invoiceFilter(admin, query())).toEqual({ where: '1 = 1', params: [] });
  });

  it('Manager luôn bị giới hạn theo tòa của mình, kể cả khi chọn tòa khác', () => {
    expect(invoiceFilter(manager, query())).toEqual({ where: 'bd.manager_id = ?', params: [7] });
    const filter = invoiceFilter(manager, query({ buildingId: '99' }));
    expect(filter.where).toBe('bd.manager_id = ? AND bd.id = ?');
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
