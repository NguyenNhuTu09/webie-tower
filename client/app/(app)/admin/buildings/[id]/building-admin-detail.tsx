'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { usePathname, useParams, useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useAuth } from '@/components/auth/auth-provider';
import { FormAlert } from '@/components/auth/form-alert';
import { ConfirmDialog } from '@/components/admin/confirm-dialog';
import { FloorFormDialog } from '@/components/admin/floor-form-dialog';
import { FloorPlanCard } from '@/components/admin/floor-plan-card';
import { FloorRoomsCard } from '@/components/admin/floor-rooms-card';
import { TenantsCard } from '@/components/admin/tenants-card';
import { ManagerSelect, useManagerCount } from '@/components/admin/manager-select';
import {
  Button,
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
  Table,
  TBody,
  TD,
  TH,
  THead,
  TR,
  Textarea,
  useToast,
} from '@/components/ui';
import { adminApi, ApiError, catalogApi, errorMessage, type BuildingDetail, type Floor } from '@/lib/api';
import { buildingFormSchema, nextFloorNumber, type BuildingForm } from '@/lib/admin/schemas';
import { applyApiErrors } from '@/lib/form-errors';
import { queryKeys } from '@/lib/query-keys';
import { BUILDING_STATUS, statusView } from '@/lib/status';

/** /admin/buildings/[id]: sửa thông tin tòa, gán Manager (Admin), quản lý tầng, xóa tòa (Admin). */
export function BuildingAdminDetail() {
  const params = useParams<{ id: string }>();
  const id = Number(params.id);
  const valid = Number.isInteger(id) && id > 0;
  const { user } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { data: building, isPending, error, refetch } = useQuery({
    queryKey: queryKeys.buildings.detail(id),
    queryFn: ({ signal }) => catalogApi.getBuilding(id, signal),
    enabled: valid,
  });

  if (!valid || (error instanceof ApiError && error.status === 404)) {
    return <EmptyState title="Không tìm thấy tòa nhà" description="Tòa nhà không tồn tại hoặc bạn không có quyền xem." />;
  }
  if (error) return <ErrorState message={errorMessage(error)} onRetry={() => refetch()} />;
  if (isPending || !user) return <Skeleton className="h-96 w-full rounded-card" />;

  const isAdmin = user.role === 'ADMIN';
  const canManage = isAdmin || building.manager?.id === user.id;
  // Tầng đang xem phòng: ?floor= trên URL, mặc định tầng thấp nhất
  const byNumber = [...building.floors].sort((a, b) => a.floorNumber - b.floorNumber);
  const requested = Number(searchParams.get('floor'));
  const floorId = byNumber.find((f) => f.id === requested)?.id ?? byNumber[0]?.id ?? null;
  const selectFloor = (id: number) => router.replace(`${pathname}?floor=${id}`, { scroll: false });

  return (
    <>
      <PageHeader
        title={building.name}
        description={
          <Link href="/admin/buildings" className="hover:text-navy">
            ← Tòa nhà · {building.address}
          </Link>
        }
        actions={
          <>
            <StatusBadge status={statusView(BUILDING_STATUS, building.status)} />
            {building.status === 'ACTIVE' && (
              <Link href={`/buildings/${building.id}`} className="text-sm font-medium text-teal hover:underline">
                Xem trang công khai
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
      <div className="grid max-w-6xl grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="space-y-6">
          <FloorsCard building={building} canManage={canManage} selectedFloorId={floorId} onSelectFloor={selectFloor} />
          <FloorRoomsCard floors={byNumber} floorId={floorId} onFloorChange={selectFloor} canManage={canManage} />
          <FloorPlanCard floor={byNumber.find((f) => f.id === floorId) ?? null} canManage={canManage} />
          {canManage && <TenantsCard buildingId={building.id} />}
        </div>
        <div className="space-y-6">
          <InfoCard building={building} canManage={canManage} isAdmin={isAdmin} />
          <ManagerCard key={building.manager?.id ?? 'none'} building={building} isAdmin={isAdmin} />
          {isAdmin && <DeleteCard building={building} />}
        </div>
      </div>
    </>
  );
}

function FloorsCard({
  building,
  canManage,
  selectedFloorId,
  onSelectFloor,
}: {
  building: BuildingDetail;
  canManage: boolean;
  selectedFloorId: number | null;
  onSelectFloor: (id: number) => void;
}) {
  const toast = useToast();
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState<Floor | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [deleting, setDeleting] = useState<Floor | null>(null);
  const floors = [...building.floors].sort((a, b) => b.floorNumber - a.floorNumber);

  const remove = useMutation({
    mutationFn: (floor: Floor) => adminApi.deleteFloor(floor.id),
    onSuccess: (_, floor) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.buildings.all });
      toast.success(`Đã xóa ${floor.name}`);
      setDeleting(null);
    },
    onError: (err) => {
      toast.error(errorMessage(err));
      setDeleting(null);
    },
  });

  function openForm(floor: Floor | null) {
    setEditing(floor);
    setFormOpen(true);
  }

  return (
    <Card>
      <CardHeader
        title="Tầng"
        description={`${building.floors.length} tầng · ${building.seatCount} ghế, ${building.availableSeatCount} ghế đang trống`}
        actions={canManage && <Button size="sm" onClick={() => openForm(null)}>Thêm tầng</Button>}
      />
      {floors.length === 0 ? (
        <CardBody>
          <EmptyState title="Tòa chưa có tầng nào" description={canManage ? 'Thêm tầng trước, sau đó thêm phòng cho từng tầng.' : 'Chưa có tầng nào được tạo.'} />
        </CardBody>
      ) : (
        <Table className="rounded-none border-0">
          <THead>
            <tr>
              <TH className="w-20">Số</TH>
              <TH>Tên tầng</TH>
              <TH className="text-right">Phòng</TH>
              <TH className="text-right">Ghế trống</TH>
              {canManage && <TH className="sr-only">Thao tác</TH>}
            </tr>
          </THead>
          <TBody>
            {floors.map((floor) => (
              <TR key={floor.id} className={floor.id === selectedFloorId ? 'bg-amber-50/60' : undefined}>
                <TD className="font-semibold tabular-nums text-navy">{floor.floorNumber}</TD>
                <TD>{floor.name}</TD>
                <TD className="text-right tabular-nums">
                  <button
                    type="button"
                    onClick={() => onSelectFloor(floor.id)}
                    className="rounded px-1.5 font-medium text-teal hover:underline"
                    aria-label={`Xem ${floor.roomCount} phòng của ${floor.name}`}
                  >
                    {floor.roomCount}
                  </button>
                </TD>
                <TD className="text-right tabular-nums">
                  {floor.availableSeatCount}
                  <span className="text-muted">/{floor.seatCount}</span>
                </TD>
                {canManage && (
                  <TD className="whitespace-nowrap text-right">
                    <button type="button" onClick={() => openForm(floor)} className="rounded px-2 py-1 text-sm font-medium text-navy hover:bg-navy-50">
                      Sửa
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleting(floor)}
                      disabled={floor.roomCount > 0}
                      title={floor.roomCount > 0 ? 'Tầng còn phòng, xóa hết phòng trước' : undefined}
                      className="rounded px-2 py-1 text-sm font-medium text-danger hover:bg-danger-50 disabled:cursor-not-allowed disabled:text-muted disabled:hover:bg-transparent"
                    >
                      Xóa
                    </button>
                  </TD>
                )}
              </TR>
            ))}
          </TBody>
        </Table>
      )}
      {canManage && (
        <>
          {formOpen && (
            <FloorFormDialog
              key={editing?.id ?? 'new'}
              buildingId={building.id}
            floor={editing}
            defaultNumber={nextFloorNumber(building.floors.map((f) => f.floorNumber))}
              open
              onClose={() => setFormOpen(false)}
            />
          )}
          <ConfirmDialog
            open={deleting !== null}
            title={`Xóa ${deleting?.name ?? 'tầng'}?`}
            description="Tầng chưa có phòng nào nên xóa được. Thao tác này không hoàn tác."
            confirmLabel="Xóa tầng"
            pending={remove.isPending}
            onConfirm={() => deleting && remove.mutate(deleting)}
            onClose={() => setDeleting(null)}
          />
        </>
      )}
    </Card>
  );
}

function InfoCard({ building, canManage, isAdmin }: { building: BuildingDetail; canManage: boolean; isAdmin: boolean }) {
  const toast = useToast();
  const queryClient = useQueryClient();
  const [formError, setFormError] = useState<string | null>(null);
  const values = {
    name: building.name,
    address: building.address,
    description: building.description ?? '',
    status: building.status,
  };
  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isSubmitting, isDirty, dirtyFields },
  } = useForm<BuildingForm>({ resolver: zodResolver(buildingFormSchema), defaultValues: values });

  // Dữ liệu mới từ server (sau khi lưu ở đây hoặc ở tab khác) thay cho giá trị cũ trong form
  useEffect(() => {
    reset({ name: building.name, address: building.address, description: building.description ?? '', status: building.status });
  }, [building.name, building.address, building.description, building.status, reset]);

  const onSubmit = handleSubmit(async (form) => {
    setFormError(null);
    // Chỉ gửi ô đã đổi; Manager không được gửi status
    const body: adminApi.UpdateBuildingBody = {};
    if (dirtyFields.name) body.name = form.name;
    if (dirtyFields.address) body.address = form.address;
    if (dirtyFields.description) body.description = form.description || null;
    if (dirtyFields.status && isAdmin) body.status = form.status;
    try {
      const updated = await adminApi.updateBuilding(building.id, body);
      queryClient.setQueryData(queryKeys.buildings.detail(building.id), updated);
      void queryClient.invalidateQueries({ queryKey: queryKeys.buildings.all });
      toast.success('Đã lưu thông tin tòa nhà');
    } catch (error) {
      setFormError(applyApiErrors(error, setError, ['name', 'address', 'description', 'status']));
    }
  });

  return (
    <Card>
      <CardHeader title="Thông tin" />
      <CardBody>
        <form onSubmit={onSubmit} noValidate className="space-y-4">
          <FormAlert message={formError} />
          <fieldset disabled={!canManage} className="space-y-4">
            <Field label="Tên tòa nhà" required error={errors.name?.message}>
              {(props) => <Input {...props} {...register('name')} />}
            </Field>
            <Field label="Địa chỉ" required error={errors.address?.message}>
              {(props) => <Input {...props} {...register('address')} />}
            </Field>
            <Field label="Mô tả" error={errors.description?.message}>
              {(props) => <Textarea {...props} rows={3} {...register('description')} />}
            </Field>
            <Field
              label="Trạng thái"
              error={errors.status?.message}
              hint={isAdmin ? 'Tạm ngừng: tòa ẩn khỏi trang công khai, không nhận đặt chỗ mới.' : 'Chỉ Admin đổi được trạng thái.'}
            >
              {(props) => (
                <Select {...props} disabled={!isAdmin} {...register('status')}>
                  <option value="ACTIVE">Hoạt động</option>
                  <option value="INACTIVE">Tạm ngừng</option>
                </Select>
              )}
            </Field>
          </fieldset>
          {canManage && (
            <div className="flex justify-end gap-2">
              {isDirty && (
                <Button type="button" variant="ghost" onClick={() => reset()}>
                  Hoàn tác
                </Button>
              )}
              <Button type="submit" variant="secondary" loading={isSubmitting} disabled={!isDirty}>
                Lưu thay đổi
              </Button>
            </div>
          )}
        </form>
      </CardBody>
    </Card>
  );
}

function ManagerCard({ building, isAdmin }: { building: BuildingDetail; isAdmin: boolean }) {
  const toast = useToast();
  const queryClient = useQueryClient();
  const managerCount = useManagerCount(isAdmin);
  // Component được key theo Manager hiện tại nên giá trị đầu luôn khớp server
  const [value, setValue] = useState(building.manager ? String(building.manager.id) : '');

  const assign = useMutation({
    mutationFn: () => adminApi.assignManager(building.id, value ? Number(value) : null),
    onSuccess: (updated) => {
      queryClient.setQueryData(queryKeys.buildings.detail(building.id), updated);
      void queryClient.invalidateQueries({ queryKey: queryKeys.buildings.all });
      toast.success(updated.manager ? `Đã gán ${updated.manager.fullName} làm Manager` : 'Đã bỏ gán Manager');
    },
    onError: (err) => toast.error(errorMessage(err)),
  });

  const current = building.manager ? String(building.manager.id) : '';

  return (
    <Card>
      <CardHeader title="Manager" />
      <CardBody className="space-y-3 text-sm">
        {building.manager ? (
          <div>
            <p className="font-medium text-ink">{building.manager.fullName}</p>
            <p className="text-muted">{building.manager.email}</p>
          </div>
        ) : (
          <p className="text-muted">Chưa có Manager. Chỉ Admin quản lý được tòa này.</p>
        )}
        {isAdmin && (
          <>
            <Field label="Đổi Manager" hint={managerCount === 0 ? 'Chưa có tài khoản Manager nào đang hoạt động.' : undefined}>
              {(props) => <ManagerSelect {...props} value={value} onChange={(e) => setValue(e.target.value)} />}
            </Field>
            <div className="flex justify-end">
              <Button size="sm" variant="secondary" loading={assign.isPending} disabled={value === current} onClick={() => assign.mutate()}>
                {value ? 'Gán Manager' : 'Bỏ gán'}
              </Button>
            </div>
          </>
        )}
      </CardBody>
    </Card>
  );
}

function DeleteCard({ building }: { building: BuildingDetail }) {
  const toast = useToast();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const empty = building.floors.length === 0;

  const remove = useMutation({
    mutationFn: () => adminApi.deleteBuilding(building.id),
    onSuccess: () => {
      queryClient.removeQueries({ queryKey: queryKeys.buildings.detail(building.id) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.buildings.all });
      toast.success(`Đã xóa tòa ${building.name}`);
      router.replace('/admin/buildings');
    },
    onError: (err) => {
      toast.error(errorMessage(err));
      setOpen(false);
    },
  });

  return (
    <Card className="ring-danger/25">
      <CardHeader title="Xóa tòa nhà" />
      <CardBody className="space-y-3 text-sm text-muted">
        <p>
          {empty
            ? 'Tòa chưa có tầng nào nên xóa được.'
            : 'Tòa còn tầng nên không xóa được. Muốn ngừng dùng, hãy chuyển trạng thái sang Tạm ngừng.'}
        </p>
        <div className="flex justify-end">
          <Button size="sm" variant="danger" disabled={!empty} onClick={() => setOpen(true)}>
            Xóa tòa nhà
          </Button>
        </div>
      </CardBody>
      <ConfirmDialog
        open={open}
        title={`Xóa ${building.name}?`}
        description="Tòa nhà sẽ bị xóa hẳn. Thao tác này không hoàn tác."
        confirmLabel="Xóa tòa nhà"
        pending={remove.isPending}
        onConfirm={() => remove.mutate()}
        onClose={() => setOpen(false)}
      />
    </Card>
  );
}
