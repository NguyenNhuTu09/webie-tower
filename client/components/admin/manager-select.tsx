'use client';

import { useQuery } from '@tanstack/react-query';
import type { SelectHTMLAttributes } from 'react';
import { Select } from '@/components/ui';
import { adminApi } from '@/lib/api';
import { queryKeys } from '@/lib/query-keys';

const QUERY = { role: 'MANAGER', status: 'ACTIVE', limit: 100 } as const;

/** Chọn Manager đang hoạt động (GET /users, chỉ Admin). value "" = chưa gán. */
export function ManagerSelect(props: Omit<SelectHTMLAttributes<HTMLSelectElement>, 'children'>) {
  const { data, isPending, isError } = useQuery({
    queryKey: queryKeys.users.list(QUERY),
    queryFn: ({ signal }) => adminApi.listUsers(QUERY, signal),
  });
  return (
    <Select {...props} disabled={props.disabled || isPending}>
      <option value="">{isPending ? 'Đang tải…' : isError ? 'Không tải được danh sách' : 'Chưa gán Manager'}</option>
      {data?.items.map((user) => (
        <option key={user.id} value={user.id}>
          {user.fullName} · {user.email}
        </option>
      ))}
    </Select>
  );
}

/** Có Manager nào để gán không (để gợi ý tạo tài khoản Manager trước). */
export function useManagerCount(enabled = true): number | undefined {
  const { data } = useQuery({
    queryKey: queryKeys.users.list(QUERY),
    queryFn: ({ signal }) => adminApi.listUsers(QUERY, signal),
    enabled,
  });
  return data?.total;
}
