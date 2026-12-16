'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { FormAlert } from '@/components/auth/form-alert';
import { Button, Dialog, Field, Input, Textarea, useToast } from '@/components/ui';
import { adminApi, ApiError, type Floor } from '@/lib/api';
import { floorFormSchema, suggestFloorName, type FloorForm } from '@/lib/admin/schemas';
import { applyApiErrors } from '@/lib/form-errors';
import { linesToList } from '@/lib/plan';
import { queryKeys } from '@/lib/query-keys';

const FORM_ID = 'floor-form';

/** Thêm tầng (floor = null) hoặc sửa tầng. Chỉ render khi mở (kèm key) để form luôn bắt đầu từ giá trị mới. */
export function FloorFormDialog({
  buildingId,
  floor,
  defaultNumber,
  open,
  onClose,
}: {
  buildingId: number;
  floor: Floor | null;
  defaultNumber: number;
  open: boolean;
  onClose: () => void;
}) {
  const toast = useToast();
  const queryClient = useQueryClient();
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    setValue,
    formState: { errors, dirtyFields },
  } = useForm<FloorForm>({
    resolver: zodResolver(floorFormSchema),
    // Điền sẵn tầng đang sửa, hoặc số tầng kế tiếp khi thêm mới
    defaultValues: floor
      ? {
          floorNumber: floor.floorNumber,
          name: floor.name,
          description: floor.description ?? '',
          isBookable: floor.isBookable,
          amenities: floor.amenities.join('\n'),
        }
      : { floorNumber: defaultNumber, name: suggestFloorName(defaultNumber), description: '', isBookable: true, amenities: '' },
  });

  const save = useMutation({
    mutationFn: (values: FloorForm) => {
      const body = {
        floorNumber: values.floorNumber,
        name: values.name,
        description: values.description || null,
        isBookable: values.isBookable,
        amenities: linesToList(values.amenities),
      };
      return floor ? adminApi.updateFloor(floor.id, body) : adminApi.createFloor(buildingId, body);
    },
    onSuccess: (saved) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.buildings.all });
      toast.success(floor ? `Đã lưu ${saved.name}` : `Đã thêm ${saved.name}`);
      onClose();
    },
    onError: (error) => {
      if (error instanceof ApiError && error.errorCode === 'FLOOR_NUMBER_TAKEN') {
        setError('floorNumber', { type: 'server', message: 'Số tầng này đã có trong tòa' });
        return;
      }
      setFormError(applyApiErrors(error, setError, ['floorNumber', 'name', 'description', 'isBookable', 'amenities']));
    },
  });

  const numberField = register('floorNumber', { valueAsNumber: true });

  return (
    <Dialog
      open={open}
      onClose={onClose}
      size="sm"
      title={floor ? `Sửa ${floor.name}` : 'Thêm tầng'}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={save.isPending}>
            Hủy
          </Button>
          <Button type="submit" form={FORM_ID} loading={save.isPending}>
            {floor ? 'Lưu' : 'Thêm tầng'}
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
          save.mutate(values);
        })}
      >
        <FormAlert message={formError} />
        <Field label="Số tầng" required error={errors.floorNumber?.message} hint="Dùng để sắp xếp. 0 là tầng trệt, số âm là tầng hầm.">
          {(props) => (
            <Input
              {...props}
              type="number"
              min={-10}
              max={200}
              {...numberField}
              onChange={(event) => {
                void numberField.onChange(event);
                // Khi thêm mới và chưa tự đặt tên, tên đi theo số tầng
                const value = Number(event.target.value);
                if (!floor && !dirtyFields.name && Number.isInteger(value)) setValue('name', suggestFloorName(value));
              }}
            />
          )}
        </Field>
        <Field label="Tên tầng" required error={errors.name?.message}>
          {(props) => <Input {...props} {...register('name')} />}
        </Field>
        <Field label="Mô tả ngắn" error={errors.description?.message} hint="Hiện cạnh tên tầng, vd. 21 chỗ: 16 bàn + 5 quầy cửa sổ.">
          {(props) => <Input {...props} maxLength={500} {...register('description')} />}
        </Field>
        <Field label="Tiện ích" error={errors.amenities?.message} hint="Mỗi dòng một tiện ích.">
          {(props) => <Textarea {...props} rows={3} {...register('amenities')} />}
        </Field>
        <label className="flex items-start gap-3 rounded-control border border-line px-3 py-2.5 text-sm">
          <input type="checkbox" className="mt-0.5 size-4 accent-navy" {...register('isBookable')} />
          <span>
            <span className="font-medium text-ink">Có chỗ đặt</span>
            <span className="block text-muted">Bỏ chọn cho tầng chỉ để xem như rooftop cafe, hầm xe.</span>
          </span>
        </label>
      </form>
    </Dialog>
  );
}
