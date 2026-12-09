import { api } from './client';
import type { QueryParams } from './schema-helpers';
import type { DashboardSummary, ExpiringReport, RevenueReport } from './types';

export type SummaryQuery = QueryParams<'/dashboard/summary', 'get'>;
export type RevenueQuery = QueryParams<'/dashboard/revenue', 'get'>;
export type ExpiringQuery = QueryParams<'/dashboard/expiring', 'get'>;

/** GET /dashboard/summary (Admin: toàn hệ thống; Manager: tòa của mình) */
export function getSummary(query: Partial<SummaryQuery> = {}, signal?: AbortSignal): Promise<DashboardSummary> {
  return api<DashboardSummary>('/dashboard/summary', { query: { ...query }, signal });
}

/** GET /dashboard/revenue */
export function getRevenue(query: Partial<RevenueQuery> = {}, signal?: AbortSignal): Promise<RevenueReport> {
  return api<RevenueReport>('/dashboard/revenue', { query: { ...query }, signal });
}

/** GET /dashboard/expiring */
export function getExpiring(query: Partial<ExpiringQuery> = {}, signal?: AbortSignal): Promise<ExpiringReport> {
  return api<ExpiringReport>('/dashboard/expiring', { query: { ...query }, signal });
}
