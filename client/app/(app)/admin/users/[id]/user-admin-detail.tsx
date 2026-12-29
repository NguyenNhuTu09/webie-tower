'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { ConfirmDialog } from '@/components/admin/confirm-dialog';
import { StaffBookingTable } from '@/components/admin/staff-booking-table';
import { useAuth } from '@/components/auth/auth-provider';
import { FormAlert } from '@/components/auth/form-alert';
import {
  Badge,
  Button,
  buttonClass,
  Card,
  CardBody,
  CardHeader,
  EmptyState,
  ErrorState,
  Field,
  Input,
  PageHeader,
  Select,
  Skeleton,
  StatusBadge,
  useToast,
} from '@/components/ui';
import { adminApi, ApiError, catalogApi, errorMessage, type User, type UserDetail, type UserRole } from '@/lib/api';
import { canChangeAccess, profileChanges, ROLE_HINTS, userProfileFormSchema, type UserProfileForm } from '@/lib/admin/users';
import { formatDateTime } from '@/lib/format';
import { applyApiErrors } from '@/lib/form-errors';
import { queryKeys } from '@/lib/query-keys';
import { ROLE_LABELS, statusView, USER_STATUS } from '@/lib/status';

const BUILDINGS_QUERY = { managedOnly: 'true', limit: 100 };

/** /admin/users/[id] (Admin): sửa hồ sơ, đổi vai trò, khóa / mở khóa, xem booking gần đây. */
export function UserAdminDetail() {
  const params = useParams<{ id: string }>();
  const id = Number(params.id);
  const valid = Number.isInteger(id) && id > 0;
  const { user: actor } = useAuth();
  const { data: user, isPending, error, refetch } = useQuery({
    queryKey: queryKeys.users.detail(id),
    queryFn: ({ signal }) => adminApi.getUser(id, signal),
    enabled: valid,
  });

  if (!valid || (error instanceof ApiError && error.status === 404)) {
    return (
      <EmptyState
        title="Không tìm thấy tài khoản"
        action={
          <Link href="/admin/users" className={buttonClass({ size: 'sm' })}>
            Về danh sách
          </Link>
        }
      />
    );
  }
  if (error) return <ErrorState message={errorMessage(error)} onRetry={() => refetch()} />;
  if (isPending || !actor) return <Skeleton className="h-96 w-full rounded-card" />;

  const self = !canChangeAccess(actor, user);

  return (
    <>
      <PageHeader
        title={user.fullName}
        description={
          <Link href="/admin/users" className="hover:text-navy">
            ← Người dùng · {user.email}
          </Link>
        }
        actions={
          <>
            <Badge>{ROLE_LABELS[user.role] ?? user.role}</Badge>
            <StatusBadge status={statusView(USER_STATUS, user.status)} />
          </>
        }
      />
      {self && (
        <div className="mb-6 rounded-card border border-line bg-subtle px-4 py-3 text-sm text-muted">
          Đây là tài khoản của bạn. Bạn không thể tự đổi vai trò hay tự khóa mình.
        </div>
      )}
      <div className="grid max-w-6xl grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="space-y-6">
          <ProfileCard key={`${user.fullName}|${user.phone ?? ''}`} user={user} />
          <RecentBookingsCard user={user} />
        </div>
        <div className="space-y-6">
          <RoleCard key={user.role} user={user} disabled={self} />
          {user.role === 'MANAGER' && <ManagedBuildingsCard userId={user.id} />}
          <StatusCard user={user} disabled={self} />
        </div>
      </div>
    </>
  );
}

/** Cập nhật cache chi tiết (giữ booking gần đây) và danh sách sau khi sửa. */
function useApplyUser(id: number) {
  const queryClient = useQueryClient();
  return (updated: User) => {
    queryClient.setQueryData<UserDetail>(queryKeys.users.detail(id), (old) => (old ? { ...old, ...updated } : old));
    void queryClient.invalidateQueries({ queryKey: ['users', 'list'] });
  };
}

function ProfileCard({ user }: { user: UserDetail }) {
  const toast = useToast();
  const apply = useApplyUser(user.id);
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isDirty },
  } = useForm<UserProfileForm>({
    resolver: zodResolver(userProfileFormSchema),
    defaultValues: { fullName: user.fullName, phone: user.phone ?? '' },
  });
  const save = useMutation({
    mutationFn: (body: NonNullable<ReturnType<typeof profileChanges>>) => adminApi.updateUser(user.id, body),
    onSuccess: (updated) => {
      apply(updated);
      toast.success('Đã lưu hồ sơ');
    },
    onError: (error) => setFormError(applyApiErrors(error, setError, ['fullName', 'phone'])),
  });

  return (
    <Card>
      <CardHeader title="Hồ sơ" />
      <CardBody>
        <form
          noValidate
          className="space-y-4"
          onSubmit={handleSubmit((values) => {
            setFormError(null);
            const changes = profileChanges(user, values);
            if (changes) save.mutate(changes);
          })}
        >
          <FormAlert message={formError} />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Họ tên" required error={errors.fullName?.message}>
              {(props) => <Input {...props} {...register('fullName')} />}
            </Field>
            <Field label="Số điện thoại" error={errors.phone?.message} hint="Để trống để xóa số.">
              {(props) => <Input {...props} type="tel" {...register('phone')} />}
            </Field>
          </div>
          <dl className="grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-muted">Email đăng nhập</dt>
              <dd className="text-ink">{user.email}</dd>
            </div>
            <div>
              <dt className="text-muted">Tạo lúc</dt>
              <dd className="text-ink">{formatDateTime(user.createdAt)}</dd>
            </div>
          </dl>
          <div className="flex justify-end">
            <Button type="submit" size="sm" variant="secondary" disabled={!isDirty} loading={save.isPending}>
              Lưu hồ sơ
            </Button>
          </div>
        </form>
      </CardBody>
    </Card>
  );
}

function RoleCard({ user, disabled }: { user: UserDetail; disabled: boolean }) {
  const toast = useToast();
  const apply = useApplyUser(user.id);
  // Component được key theo vai trò hiện tại nên giá trị đầu luôn khớp server
  const [role, setRole] = useState<UserRole>(user.role);
  const change = useMutation({
    mutationFn: () => adminApi.updateUser(user.id, { role }),
    onSuccess: (updated) => {
      apply(updated);
      toast.success(`Đã đổi vai trò thành ${ROLE_LABELS[updated.role]}`);
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  return (
    <Card>
      <CardHeader title="Vai trò" />
      <CardBody className="space-y-3 text-sm">
        <Field label="Vai trò" hint={ROLE_HINTS[role]}>
          {(props) => (
            <Select {...props} value={role} disabled={disabled} onChange={(e) => setRole(e.target.value as UserRole)}>
              {(['USER', 'MANAGER', 'ADMIN'] as const).map((value) => (
                <option key={value} value={value}>
                  {ROLE_LABELS[value]}
                </option>
              ))}
            </Select>
          )}
        </Field>
        {user.role === 'MANAGER' && role !== 'MANAGER' && (
          <p className="text-xs text-amber-deep">Các tòa người này đang quản lý vẫn giữ tên họ cho tới khi Admin gán Manager khác.</p>
        )}
        {!disabled && (
          <div className="flex justify-end">
            <Button size="sm" variant="secondary" disabled={role === user.role} loading={change.isPending} onClick={() => change.mutate()}>
              Đổi vai trò
            </Button>
          </div>
        )}
      </CardBody>
    </Card>
  );
}

function StatusCard({ user, disabled }: { user: UserDetail; disabled: boolean }) {
  const toast = useToast();
  const apply = useApplyUser(user.id);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const locked = user.status === 'LOCKED';
  const toggle = useMutation({
    mutationFn: () => adminApi.updateUser(user.id, { status: locked ? 'ACTIVE' : 'LOCKED' }),
    onSuccess: (updated) => {
      apply(updated);
      setConfirmOpen(false);
      toast.success(updated.status === 'LOCKED' ? `Đã khóa ${updated.email}` : `Đã mở khóa ${updated.email}`);
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  return (
    <Card>
      <CardHeader title="Trạng thái" actions={<StatusBadge status={statusView(USER_STATUS, user.status)} />} />
      <CardBody className="space-y-3 text-sm">
        <p className="text-muted">
          {locked
            ? 'Tài khoản đang bị khóa: không đăng nhập được, các phiên cũ đã bị đăng xuất.'
            : 'Khóa tài khoản sẽ đăng xuất người này khỏi mọi thiết bị ngay lập tức. Booking đã có vẫn giữ nguyên.'}
        </p>
        {!disabled &&
          (locked ? (
            <Button size="sm" variant="secondary" className="w-full" loading={toggle.isPending} onClick={() => toggle.mutate()}>
              Mở khóa tài khoản
            </Button>
          ) : (
            <Button size="sm" variant="danger" className="w-full" onClick={() => setConfirmOpen(true)}>
              Khóa tài khoản
            </Button>
          ))}
      </CardBody>
      <ConfirmDialog
        open={confirmOpen}
        title={`Khóa tài khoản ${user.email}?`}
        description="Người này sẽ bị đăng xuất ngay và không đăng nhập lại được cho tới khi bạn mở khóa."
        confirmLabel="Khóa tài khoản"
        pending={toggle.isPending}
        onConfirm={() => toggle.mutate()}
        onClose={() => setConfirmOpen(false)}
      />
    </Card>
  );
}

function ManagedBuildingsCard({ userId }: { userId: number }) {
  const { data, isPending } = useQuery({
    queryKey: queryKeys.buildings.list(BUILDINGS_QUERY),
    queryFn: ({ signal }) => catalogApi.listBuildings(BUILDINGS_QUERY, signal),
  });
  const managed = data?.items.filter((b) => b.manager?.id === userId) ?? [];

  return (
    <Card>
      <CardHeader title="Tòa đang quản lý" />
      <CardBody className="text-sm">
        {isPending ? (
          <Skeleton className="h-12 w-full" />
        ) : managed.length === 0 ? (
          <p className="text-muted">Chưa được gán tòa nào. Gán ở trang quản lý của từng tòa.</p>
        ) : (
          <ul className="space-y-1.5">
            {managed.map((b) => (
              <li key={b.id}>
                <Link href={`/admin/buildings/${b.id}`} className="font-medium text-navy hover:underline">
                  {b.name}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </CardBody>
    </Card>
  );
}

function RecentBookingsCard({ user }: { user: UserDetail }) {
  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-base font-semibold text-navy">Booking gần đây</h2>
        {user.bookingCount > 0 && (
          <Link href={`/admin/bookings?userId=${user.id}`} className="text-sm font-medium text-teal hover:underline">
            Xem tất cả {user.bookingCount} booking
          </Link>
        )}
      </div>
      {user.recentBookings.length === 0 ? (
        <p className="rounded-card border border-dashed border-line px-4 py-6 text-center text-sm text-muted">
          {user.role === 'USER' ? 'Khách này chưa đặt chỗ lần nào.' : 'Tài khoản quản lý không tự đặt chỗ.'}
        </p>
      ) : (
        <StaffBookingTable bookings={user.recentBookings} showTenant={false} />
      )}
    </section>
  );
}
