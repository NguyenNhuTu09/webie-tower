import { api } from './client';
import type { HealthStatus } from './types';

/** GET /health: server và database còn chạy không. */
export function getHealth(signal?: AbortSignal): Promise<HealthStatus> {
  return api<HealthStatus>('/health', { auth: false, signal });
}
