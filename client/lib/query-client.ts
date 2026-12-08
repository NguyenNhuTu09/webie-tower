import { QueryClient } from '@tanstack/react-query';
import { ApiError } from './api/errors';

/** Không thử lại lỗi 4xx (sai dữ liệu, không có quyền...), chỉ thử lại lỗi mạng / 5xx tối đa 2 lần. */
function shouldRetry(failureCount: number, error: unknown): boolean {
  if (error instanceof ApiError && error.status >= 400 && error.status < 500) return false;
  return failureCount < 2;
}

export function makeQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        retry: shouldRetry,
        refetchOnWindowFocus: false,
      },
      mutations: {
        retry: false,
      },
    },
  });
}
