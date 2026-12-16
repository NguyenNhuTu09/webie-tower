'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { CreateUserDialog } from '@/components/admin/create-user-dialog';
import {
  Badge,
  Button,
  EmptyState,
  ErrorState,
  Input,
  PageHeader,
  Pagination,
  Select,
  Skeleton,
  StatusBadge,
  Table,
  Tabs,
  TBody,
  TD,
  TH,
  THead,
  TR,
} from '@/components/ui';
import { adminApi, type UserRole, type UserStatus } from '@/lib/api';
import { formatDate } from '@/lib/format';
import { queryKeys } from '@/lib/query-keys';
import { ROLE_LABELS, statusView, USER_STATUS } from '@/lib/status';

type RoleFilter = 'all' | UserRole;
type StatusFilter = 'all' | UserStatus;
const ROLE_TABS: Array<{ value: RoleFilter; label: string }> = [
  { value: 'all', label: 'Tất cả' },
  { value: 'MANAGER', label: 'Quản lý tòa' },
  { value: 'USER', label: 'Khách thuê' },
  { value: 'ADMIN', label: 'Quản trị viên' },
];
const LIMIT = 20;

/** /admin/users (Admin): tìm, lọc theo vai trò / trạng thái, tạo tài khoản. */
export function UserAdminList() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const q = searchParams.get('q') ?? '';
  const role = (ROLE_TABS.find((t) => t.value === searchParams.get('role'))?.value ?? 'all') as RoleFilter;
  const rawStatus = searchParams.get('status');
  const status: StatusFilter = rawStatus === 'ACTIVE' || rawStatus === 'LOCKED' ? rawStatus : 'all';
  const page = Math.max(1, Number(searchParams.get('page')) || 1);
  const [search, setSearch] = useState(q);
  const [createOpen, setCreateOpen] = useState(false);

  function go(next: { q?: string; role?: RoleFilter; status?: StatusFilter; page?: number }) {
    const params = new URLSearchParams();
    const nq = (next.q ?? q).trim();
    const nr = next.role ?? role;
    const ns = next.status ?? status;
    const np = next.page ?? 1;
    if (nq) params.set('q', nq);
    if (nr !== 'all') params.set('role', nr);
    if (ns !== 'all') params.set('status', ns);
    if (np > 1) params.set('page', String(np));
    const s = params.toString();
    router.replace(s ? `${pathname}?${s}` : pathname, { scroll: false });
  }

  // Tìm kiếm sau khi ngừng gõ 300ms
  useEffect(() => {
    if (search.trim() === q) return;
    const timer = setTimeout(() => go({ q: search }), 300);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  const query = {
    q: q || undefined,
    role: role === 'all' ? undefined : role,
    status: status === 'all' ? undefined : status,
    page,
    limit: LIMIT,
  };
  const { data, isPending, isError, error, refetch } = useQuery({
    queryKey: queryKeys.users.list(query),
    queryFn: ({ signal }) => adminApi.listUsers(query, signal),
    placeholderData: keepPreviousData,
  });
  const filtered = Boolean(q) || role !== 'all' || status !== 'all';
  const href = (id: number) => `/admin/users/${id}`;

  return (
    <>
      <PageHeader
        title="Người dùng"
        description="Tài khoản khách thuê, quản lý tòa và quản trị viên."
        actions={<Button onClick={() => setCreateOpen(true)}>Tạo tài khoản</Button>}
      />
      <Tabs value={role} onChange={(value) => go({ role: value })} items={ROLE_TABS} className="mb-4" />
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Input
          type="search"
          aria-label="Tìm người dùng"
          placeholder="Tìm theo email hoặc họ tên"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full sm:w-72"
        />
        <div className="w-full sm:w-44">
          <Select aria-label="Trạng thái tài khoản" value={status} onChange={(e) => go({ status: e.target.value as StatusFilter })}>
            <option value="all">Mọi trạng thái</option>
            <option value="ACTIVE">Đang hoạt động</option>
            <option value="LOCKED">Đã khóa</option>
          </Select>
        </div>
      </div>

      {isPending ? (
        <Skeleton className="h-64 w-full rounded-card" />
      ) : isError ? (
        <ErrorState message={error.message} onRetry={() => refetch()} />
      ) : data.items.length === 0 ? (
        <EmptyState
          title={filtered ? 'Không có tài khoản nào khớp bộ lọc' : 'Chưa có tài khoản nào'}
          description={filtered ? 'Thử từ khóa khác hoặc bỏ bộ lọc.' : undefined}
        />
      ) : (
        <>
          <div className="hidden md:block">
            <Table>
              <THead>
                <tr>
                  <TH>Họ tên</TH>
                  <TH>Số điện thoại</TH>
                  <TH>Vai trò</TH>
                  <TH>Trạng thái</TH>
                  <TH>Tạo ngày</TH>
                </tr>
              </THead>
              <TBody>
                {data.items.map((u) => (
                  <TR key={u.id} className="cursor-pointer" onClick={() => router.push(href(u.id))}>
                    <TD>
                      <Link href={href(u.id)} className="font-semibold text-navy hover:underline" onClick={(e) => e.stopPropagation()}>
                        {u.fullName}
                      </Link>
                      <span className="block text-xs text-muted">{u.email}</span>
                    </TD>
                    <TD className="tabular-nums text-muted">{u.phone ?? '—'}</TD>
                    <TD>
                      <Badge>{ROLE_LABELS[u.role] ?? u.role}</Badge>
                    </TD>
                    <TD>
                      <StatusBadge status={statusView(USER_STATUS, u.status)} />
                    </TD>
                    <TD className="tabular-nums text-muted">{formatDate(u.createdAt)}</TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          </div>
          <ul className="space-y-3 md:hidden">
            {data.items.map((u) => (
              <li key={u.id}>
                <Link href={href(u.id)} className="block space-y-1 rounded-card bg-white shadow-card ring-1 ring-ink/[0.04] p-4">
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-semibold text-navy">{u.fullName}</span>
                    <StatusBadge status={statusView(USER_STATUS, u.status)} />
                  </div>
                  <p className="text-sm text-muted">{u.email}</p>
                  <Badge>{ROLE_LABELS[u.role] ?? u.role}</Badge>
                </Link>
              </li>
            ))}
          </ul>
          {data.total > data.limit && <Pagination page={data.page} limit={data.limit} total={data.total} onPageChange={(p) => go({ page: p })} />}
        </>
      )}
      {createOpen && <CreateUserDialog onClose={() => setCreateOpen(false)} />}
    </>
  );
}
