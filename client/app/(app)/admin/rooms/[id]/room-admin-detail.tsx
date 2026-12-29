'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useState } from 'react';
import { useAuth } from '@/components/auth/auth-provider';
import { FormAlert } from '@/components/auth/form-alert';
import { ConfirmDialog } from '@/components/admin/confirm-dialog';
import { LayoutEditor } from '@/components/admin/layout-editor';
import { PricesFields } from '@/components/admin/prices-fields';
import { RoomCombinesCard } from '@/components/admin/room-combines-card';
import { Button, Card, CardBody, CardHeader, EmptyState, ErrorState, Field, Input, PageHeader, Select, Skeleton, StatusBadge, useToast } from '@/components/ui';
import { adminApi, ApiError, catalogApi, errorMessage, type Prices, type RoomDetail, type RoomStatus, type RoomType } from '@/lib/api';
import { ROOM_TYPE_LABEL } from '@/lib/plan';
import { queryKeys } from '@/lib/query-keys';
import { ROOM_STATUS, statusView } from '@/lib/status';

/** /admin/rooms/[id]: thông tin phòng, giá thuê nguyên phòng, sơ đồ ghế, xóa phòng. */
export function RoomAdminDetail() {
  const params = useParams<{ id: string }>();
  const id = Number(params.id);
  const valid = Number.isInteger(id) && id > 0;
  const { user } = useAuth();
  const room = useQuery({
    queryKey: queryKeys.rooms.detail(id),
    queryFn: ({ signal }) => catalogApi.getRoom(id, signal),
    enabled: valid,
  });
  const buildingId = room.data?.buildingId ?? 0;
  const building = useQuery({
    queryKey: queryKeys.buildings.detail(buildingId),
    queryFn: ({ signal }) => catalogApi.getBuilding(buildingId, signal),
    enabled: buildingId > 0,
  });

  if (!valid || (room.error instanceof ApiError && room.error.status === 404)) {
    return <EmptyState title="Không tìm thấy phòng" description="Phòng không tồn tại hoặc bạn không có quyền xem." />;
  }
  if (room.error) return <ErrorState message={errorMessage(room.error)} onRetry={() => room.refetch()} />;
  if (!room.data || !user || building.isPending) return <Skeleton className="h-96 w-full rounded-card" />;

  const r = room.data;
  const canManage = user.role === 'ADMIN' || building.data?.manager?.id === user.id;

  return (
    <>
      <PageHeader
        title={r.name}
        description={
          <Link href={`/admin/buildings/${r.building.id}?floor=${r.floor.id}`} className="hover:text-navy">
            ← {r.building.name} · {r.floor.name}
          </Link>
        }
        actions={
          <>
            <StatusBadge status={statusView(ROOM_STATUS, r.status)} />
            {r.status === 'ACTIVE' && (
              <Link href={`/rooms/${r.id}`} className="text-sm font-medium text-teal hover:underline">
                Xem trang đặt chỗ
              </Link>
            )}
          </>
        }
      />
      {!canManage && (
        <div className="mb-6 rounded-card border border-line bg-subtle px-4 py-3 text-sm text-muted">
          Bạn không quản lý tòa này nên chỉ xem được, không sửa được.
        </div>
      )}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <LayoutEditor key={r.id} room={r} canManage={canManage} />
        <div className="space-y-6">
          <RoomInfoCard key={r.updatedAt} room={r} canManage={canManage} />
          <RoomCombinesCard key={`combines-${r.combines.join(',')}`} room={r} canManage={canManage} />
          {canManage && <DeleteRoomCard room={r} />}
        </div>
      </div>
    </>
  );
}

function RoomInfoCard({ room, canManage }: { room: RoomDetail; canManage: boolean }) {
  const toast = useToast();
  const queryClient = useQueryClient();
  const [name, setName] = useState(room.name);
  const [capacity, setCapacity] = useState(room.capacity);
  const [status, setStatus] = useState<RoomStatus>(room.status);
  const [type, setType] = useState<RoomType>(room.type);
  const [planKey, setPlanKey] = useState(room.planKey ?? '');
  const [whole, setWhole] = useState(room.isWholeRentable);
  const [prices, setPrices] = useState<Prices>(room.prices);
  const [error, setError] = useState<string | null>(null);

  const body: adminApi.UpdateRoomBody = {};
  if (name.trim() !== room.name) body.name = name.trim();
  if (capacity !== room.capacity) body.capacity = capacity;
  if (status !== room.status) body.status = status;
  if (type !== room.type) body.type = type;
  if ((planKey.trim() || null) !== room.planKey) body.planKey = planKey.trim() || null;
  if (whole !== room.isWholeRentable) body.isWholeRentable = whole;
  const priceChanges = Object.fromEntries(
    (Object.keys(prices) as Array<keyof Prices>).filter((k) => prices[k] !== room.prices[k]).map((k) => [k, prices[k]]),
  );
  if (Object.keys(priceChanges).length) body.prices = priceChanges;
  const dirty = Object.keys(body).length > 0;

  const save = useMutation({
    mutationFn: () => adminApi.updateRoom(room.id, body),
    onSuccess: (updated) => {
      queryClient.setQueryData(queryKeys.rooms.detail(room.id), updated);
      void queryClient.invalidateQueries({ queryKey: ['floors'] });
      void queryClient.invalidateQueries({ queryKey: ['rooms'] });
      toast.success('Đã lưu thông tin phòng');
    },
    onError: (err) =>
      setError(
        err instanceof ApiError && err.errorCode === 'ROOM_PRICE_REQUIRED'
          ? 'Cho thuê nguyên phòng cần ít nhất một mức giá phòng.'
          : err instanceof ApiError && err.errorCode === 'PLAN_KEY_TAKEN'
            ? 'Mã sơ đồ này đã có ở phòng khác cùng tầng.'
            : errorMessage(err),
      ),
  });

  return (
    <Card>
      <CardHeader title="Thông tin phòng" />
      <CardBody>
        <form
          noValidate
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            setError(null);
            if (!name.trim()) return setError('Nhập tên phòng');
            if (!Number.isInteger(capacity) || capacity < 0) return setError('Sức chứa là số nguyên không âm');
            if (planKey.trim() && !/^[A-Za-z0-9._-]{1,50}$/.test(planKey.trim())) return setError('Mã sơ đồ chỉ gồm chữ không dấu, số, dấu chấm, gạch ngang, gạch dưới');
            if (whole && Object.values(prices).every((p) => p === null)) return setError('Cho thuê nguyên phòng cần ít nhất một mức giá phòng.');
            save.mutate();
          }}
        >
          <FormAlert message={error} />
          <fieldset disabled={!canManage} className="space-y-4">
            <Field label="Tên phòng" required>
              {(props) => <Input {...props} value={name} maxLength={100} onChange={(e) => setName(e.target.value)} />}
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Sức chứa" hint="Số người tối đa">
                {(props) => <Input {...props} type="number" min={0} value={capacity} onChange={(e) => setCapacity(Number(e.target.value))} />}
              </Field>
              <Field label="Trạng thái phòng">
                {(props) => (
                  <Select {...props} value={status} onChange={(e) => setStatus(e.target.value as RoomStatus)}>
                    <option value="ACTIVE">Hoạt động</option>
                    <option value="MAINTENANCE">Bảo trì</option>
                    <option value="CLOSED">Đóng cửa</option>
                  </Select>
                )}
              </Field>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Loại phòng">
                {(props) => (
                  <Select {...props} value={type} onChange={(e) => setType(e.target.value as RoomType)}>
                    {(Object.keys(ROOM_TYPE_LABEL) as RoomType[]).map((t) => (
                      <option key={t} value={t}>
                        {ROOM_TYPE_LABEL[t]}
                      </option>
                    ))}
                  </Select>
                )}
              </Field>
              <Field label="Mã sơ đồ" hint="unit id trong file Blender">
                {(props) => <Input {...props} value={planKey} maxLength={50} placeholder="F04_OFFICE_01" onChange={(e) => setPlanKey(e.target.value)} />}
              </Field>
            </div>
            <label className="flex items-start gap-3 rounded-control border border-line px-3 py-2.5 text-sm">
              <input type="checkbox" className="mt-0.5 size-4 accent-navy" checked={whole} onChange={(e) => setWhole(e.target.checked)} />
              <span>
                <span className="font-medium text-ink">Cho thuê nguyên phòng</span>
                <span className="block text-muted">Khách đặt cả phòng theo giá phòng bên dưới, thay vì từng ghế.</span>
              </span>
            </label>
            {whole && <PricesFields value={prices} onChange={setPrices} idPrefix="Giá phòng" />}
          </fieldset>
          {canManage && (
            <div className="flex justify-end">
              <Button type="submit" variant="secondary" loading={save.isPending} disabled={!dirty}>
                Lưu thay đổi
              </Button>
            </div>
          )}
        </form>
      </CardBody>
    </Card>
  );
}

function DeleteRoomCard({ room }: { room: RoomDetail }) {
  const toast = useToast();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const remove = useMutation({
    mutationFn: () => adminApi.deleteRoom(room.id),
    onSuccess: () => {
      queryClient.removeQueries({ queryKey: queryKeys.rooms.detail(room.id) });
      void queryClient.invalidateQueries({ queryKey: ['floors'] });
      void queryClient.invalidateQueries({ queryKey: queryKeys.buildings.all });
      toast.success(`Đã xóa phòng ${room.name}`);
      router.replace(`/admin/buildings/${room.building.id}?floor=${room.floor.id}`);
    },
    onError: (err) => {
      setOpen(false);
      toast.error(
        err instanceof ApiError && err.errorCode === 'ROOM_HAS_BOOKINGS'
          ? 'Phòng đã có booking nên không xóa được. Hãy chuyển trạng thái sang Đóng cửa.'
          : errorMessage(err),
      );
    },
  });
  return (
    <Card className="ring-danger/25">
      <CardHeader title="Xóa phòng" />
      <CardBody className="space-y-3 text-sm text-muted">
        <p>Chỉ xóa được phòng chưa từng có booking; các ghế bị xóa theo. Phòng đã có booking thì chuyển sang Đóng cửa.</p>
        <div className="flex justify-end">
          <Button size="sm" variant="danger" onClick={() => setOpen(true)}>
            Xóa phòng
          </Button>
        </div>
      </CardBody>
      <ConfirmDialog
        open={open}
        title={`Xóa ${room.name}?`}
        description={`Phòng và ${room.seats.length} ghế sẽ bị xóa hẳn. Thao tác này không hoàn tác.`}
        confirmLabel="Xóa phòng"
        pending={remove.isPending}
        onConfirm={() => remove.mutate()}
        onClose={() => setOpen(false)}
      />
    </Card>
  );
}
