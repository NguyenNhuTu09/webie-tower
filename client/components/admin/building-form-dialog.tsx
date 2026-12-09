'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { FormAlert } from '@/components/auth/form-alert';
import { Button, Dialog, Field, Input, Select, Textarea, useToast } from '@/components/ui';
import { adminApi } from '@/lib/api';
import { buildingFormSchema, type BuildingForm } from '@/lib/admin/schemas';
import { applyApiErrors } from '@/lib/form-errors';
import { queryKeys } from '@/lib/query-keys';
import { ManagerSelect } from './manager-select';

const FORM_ID = 'create-building-form';

/** Tạo tòa nhà mới (Admin), có thể gán Manager luôn. Tạo xong chuyển sang trang quản lý tòa. */
export function CreateBuildingDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const toast = useToast();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [managerId, setManagerId] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors },
  } = useForm<BuildingForm>({
    resolver: zodResolver(buildingFormSchema),
    defaultValues: { name: '', address: '', description: '', status: 'ACTIVE' },
  });

  const create = useMutation({
    mutationFn: (values: BuildingForm) =>
      adminApi.createBuilding({
        name: values.name,
        address: values.address,
        description: values.description || null,
        status: values.status,
        managerId: managerId ? Number(managerId) : null,
      }),
    onSuccess: (building) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.buildings.all });
      toast.success(`Đã tạo tòa ${building.name}`);
      reset();
      setManagerId('');
      onClose();
      router.push(`/admin/buildings/${building.id}`);
    },
    onError: (error) => setFormError(applyApiErrors(error, setError, ['name', 'address', 'description', 'status'])),
  });

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Thêm tòa nhà"
      description="Sau khi tạo, bạn thêm tầng và phòng cho tòa ở trang quản lý tòa."
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={create.isPending}>
            Hủy
          </Button>
          <Button type="submit" form={FORM_ID} loading={create.isPending}>
            Tạo tòa nhà
          </Button>
        </>
      }
    >
      <form
        id={FORM_ID}
        noValidate
        className="space-y-4"
        onSubmit={handleSubmit((values) => {
          setFormError(null);
          create.mutate(values);
        })}
      >
        <FormAlert message={formError} />
        <Field label="Tên tòa nhà" required error={errors.name?.message}>
          {(props) => <Input {...props} {...register('name')} />}
        </Field>
        <Field label="Địa chỉ" required error={errors.address?.message}>
          {(props) => <Input {...props} {...register('address')} />}
        </Field>
        <Field label="Mô tả" error={errors.description?.message} hint="Không bắt buộc. Hiện ở trang công khai của tòa.">
          {(props) => <Textarea {...props} rows={3} {...register('description')} />}
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Trạng thái" error={errors.status?.message}>
            {(props) => (
              <Select {...props} {...register('status')}>
                <option value="ACTIVE">Hoạt động</option>
                <option value="INACTIVE">Tạm ngừng</option>
              </Select>
            )}
          </Field>
          <Field label="Manager">
            {(props) => <ManagerSelect {...props} value={managerId} onChange={(e) => setManagerId(e.target.value)} />}
          </Field>
        </div>
      </form>
    </Dialog>
  );
}
