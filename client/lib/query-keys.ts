import type { ListUsersQuery, StaffBookingsQuery, StaffInvoicesQuery, TenantsQuery } from './api/admin';
import type { BookingRequest, MyBookingsQuery, MyInvoicesQuery } from './api/bookings';
import type { HoursQuery, ListBuildingsQuery, PeriodQuery } from './api/catalog';
import type { ExpiringQuery, RevenueQuery, SummaryQuery } from './api/dashboard';

/** Khóa cache TanStack Query dùng chung, để trang quản lý invalidate đúng chỗ sau khi sửa. */
export const queryKeys = {
  buildings: {
    all: ['buildings'] as const,
    list: (query: Partial<ListBuildingsQuery>) => ['buildings', 'list', query] as const,
    detail: (id: number) => ['buildings', 'detail', id] as const,
    tenants: (id: number, query: Partial<TenantsQuery>) => ['buildings', 'tenants', id, query] as const,
  },
  floors: {
    rooms: (floorId: number) => ['floors', floorId, 'rooms'] as const,
    plan: (floorId: number) => ['floors', floorId, 'plan'] as const,
  },
  rooms: {
    detail: (id: number) => ['rooms', 'detail', id] as const,
    availability: (id: number, period: PeriodQuery) => ['rooms', 'availability', id, period] as const,
    hours: (id: number, query: HoursQuery) => ['rooms', 'hours', id, query] as const,
  },
  bookings: {
    all: ['bookings'] as const,
    quote: (body: BookingRequest) => ['bookings', 'quote', body] as const,
    mine: (query: Partial<MyBookingsQuery>) => ['bookings', 'mine', query] as const,
    staff: (query: Partial<StaffBookingsQuery>) => ['bookings', 'staff', query] as const,
    detail: (id: number) => ['bookings', 'detail', id] as const,
    payments: (id: number) => ['bookings', 'payments', id] as const,
  },
  users: {
    all: ['users'] as const,
    list: (query: Partial<ListUsersQuery>) => ['users', 'list', query] as const,
    detail: (id: number) => ['users', 'detail', id] as const,
  },
  dashboard: {
    all: ['dashboard'] as const,
    summary: (query: Partial<SummaryQuery>) => ['dashboard', 'summary', query] as const,
    revenue: (query: Partial<RevenueQuery>) => ['dashboard', 'revenue', query] as const,
    expiring: (query: Partial<ExpiringQuery>) => ['dashboard', 'expiring', query] as const,
  },
  invoices: {
    all: ['invoices'] as const,
    mine: (query: Partial<MyInvoicesQuery>) => ['invoices', 'mine', query] as const,
    staff: (query: Partial<StaffInvoicesQuery>) => ['invoices', 'staff', query] as const,
    detail: (id: number) => ['invoices', 'detail', id] as const,
  },
};
