'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { FormAlert } from '@/components/auth/form-alert';
import { Button, Dialog, Field, Input, useToast } from '@/components/ui';
import { adminApi, errorMessage, type Floor } from '@/lib/api';
import { MAX_GRID_SIZE } from '@/lib/admin/layout';
import { queryKeys } from '@/lib/query-keys';

const FORM_ID = 'create-room-form';

/** Thêm phòng vào tầng: tên và kích thước lưới. Giá và ghế đặt ở trang quản lý phòng. Render khi mở. */
export function CreateRoomDialog({ floor, onClose }: { floor: Floor; onClose: () => void }) {
  const toast = useToast();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [name, setName] = useState('');
  const [rows, setRows] = useState(3);
  const [cols, setCols] = useState(4);
  const [error, setError] = useState<string | null>(null);

  const create = useMutation({
    mutationFn: () => adminApi.createRoom(floor.id, { name: name.trim(), layout: { rows, cols } }),
    onSuccess: (room) => {
      void queryClient.invalidateQueries({ queryKey: ['floors'] });
      void queryClient.invalidateQueries({ queryKey: queryKeys.buildings.all });
      toast.success(`Đã thêm phòng ${room.name}. Vẽ sơ đồ ghế và đặt giá để mở bán.`);
      onClose();
      router.push(`/admin/rooms/${room.id}`);
    },
    onError: (err) => setError(errorMessage(err)),
  });

  const sizeOk = (n: number) => Number.isInteger(n) && n >= 1 && n <= MAX_GRID_SIZE;

  return (
    <Dialog
      open
      onClose={onClose}
      size="sm"
      title={`Thêm phòng vào ${floor.name}`}
      description="Sau khi tạo, bạn vẽ sơ đồ ghế và đặt giá ở trang quản lý phòng."
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={create.isPending}>
            Hủy
          </Button>
          <Button type="submit" form={FORM_ID} loading={create.isPending}>
            Thêm phòng
          </Button>
        </>
      }
    >
      <form
        id={FORM_ID}
        noValidate
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          setError(null);
          if (!name.trim()) return setError('Nhập tên phòng');
          if (!sizeOk(rows) || !sizeOk(cols)) return setError(`Lưới từ 1 đến ${MAX_GRID_SIZE} hàng và cột`);
          create.mutate();
        }}
      >
        <FormAlert message={error} />
        <Field label="Tên phòng" required>
          {(props) => <Input {...props} value={name} maxLength={100} placeholder="Vd. Open Space B" onChange={(e) => setName(e.target.value)} />}
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Số hàng" hint="Lưới sơ đồ ghế">
            {(props) => <Input {...props} type="number" min={1} max={MAX_GRID_SIZE} value={rows} onChange={(e) => setRows(Number(e.target.value))} />}
          </Field>
          <Field label="Số cột">
            {(props) => <Input {...props} type="number" min={1} max={MAX_GRID_SIZE} value={cols} onChange={(e) => setCols(Number(e.target.value))} />}
          </Field>
        </div>
      </form>
    </Dialog>
  );
}
