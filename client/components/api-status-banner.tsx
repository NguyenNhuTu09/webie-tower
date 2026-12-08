'use client';

import { useQuery } from '@tanstack/react-query';
import { getHealth } from '@/lib/api';

/**
 * Dải cảnh báo trên cùng khi không gọi được backend (sai NEXT_PUBLIC_API_URL, server tắt, database hỏng).
 * Chạy ngầm, kiểm tra lại mỗi phút; khi mọi thứ bình thường thì không hiện gì.
 */
export function ApiStatusBanner() {
  const { isError, error, refetch, isFetching } = useQuery({
    queryKey: ['health'],
    queryFn: ({ signal }) => getHealth(signal),
    refetchInterval: 60_000,
    retry: 1,
  });

  if (!isError) return null;

  return (
    <div role="alert" className="flex items-center justify-center gap-3 bg-amber-100 px-4 py-2 text-sm text-amber-900">
      <span>{error.message || 'Không kết nối được máy chủ.'}</span>
      <button
        type="button"
        onClick={() => refetch()}
        disabled={isFetching}
        className="font-medium underline underline-offset-2 disabled:opacity-60"
      >
        {isFetching ? 'Đang thử…' : 'Thử lại'}
      </button>
    </div>
  );
}
