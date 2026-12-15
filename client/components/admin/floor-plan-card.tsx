'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { FormAlert } from '@/components/auth/form-alert';
import { FloorPlanView } from '@/components/plan/floor-plan-view';
import { Button, Card, CardBody, CardHeader, Dialog, EmptyState, ErrorState, Field, Input, Select, Skeleton, useToast } from '@/components/ui';
import { adminApi, catalogApi, errorMessage, type Floor, type FloorPlanImportResult, type Room } from '@/lib/api';
import { queryKeys } from '@/lib/query-keys';

/** Sơ đồ ảnh của tầng đang chọn trong trang quản lý tòa: xem trước và nhập file toạ độ từ Blender. */
export function FloorPlanCard({ floor, canManage }: { floor: Floor | null; canManage: boolean }) {
  const [importOpen, setImportOpen] = useState(false);
  const plan = useQuery({
    queryKey: queryKeys.floors.plan(floor?.id ?? 0),
    queryFn: ({ signal }) => catalogApi.getFloorPlan(floor!.id, signal),
    enabled: floor !== null,
  });
  if (!floor) return null;

  const data = plan.data;
  const placedRooms = data?.rooms.filter((r) => r.planShape).length ?? 0;
  const placedSeats = data?.seats.filter((s) => s.planPoint).length ?? 0;

  return (
    <Card>
      <CardHeader
        title="Sơ đồ ảnh"
        description={
          data?.floor.plan
            ? `${floor.name} · ${placedRooms}/${data.rooms.length} phòng và ${placedSeats}/${data.seats.length} ghế đã có toạ độ`
            : `${floor.name} chưa có ảnh sơ đồ; khách sẽ thấy sơ đồ lưới.`
        }
        actions={
          canManage && (
            <Button size="sm" variant="secondary" onClick={() => setImportOpen(true)}>
              Nhập file toạ độ
            </Button>
          )
        }
      />
      <CardBody>
        {plan.error ? (
          <ErrorState message={errorMessage(plan.error)} onRetry={() => plan.refetch()} />
        ) : !data ? (
          <Skeleton className="aspect-[8/5] w-full rounded-card" />
        ) : data.floor.plan ? (
          <FloorPlanView plan={data.floor.plan} rooms={data.rooms} seats={data.seats} alt={`Sơ đồ ${floor.name}`} />
        ) : (
          <EmptyState
            title="Chưa có ảnh sơ đồ"
            description="Nhập ảnh isometric của tầng và file toạ độ xuất từ Blender để khách chọn chỗ ngay trên ảnh."
          />
        )}
      </CardBody>
      {importOpen && data && (
        <ImportPlanDialog floor={floor} currentImage={data.floor.plan?.image ?? ''} rooms={data.rooms} onClose={() => setImportOpen(false)} />
      )}
    </Card>
  );
}

type ParsedFile = Omit<adminApi.ImportFloorPlanBody, 'image'>;

/** Đọc file JSON của script render_slot_views.py: { units, seats, labels? }. */
function parsePlanFile(text: string): ParsedFile {
  const json: unknown = JSON.parse(text);
  if (!json || typeof json !== 'object' || Array.isArray(json)) throw new Error('File không phải object JSON');
  const { units, seats, labels, width, height } = json as Record<string, unknown>;
  if (units !== undefined && !Array.isArray(units)) throw new Error('units phải là mảng');
  if (seats !== undefined && !Array.isArray(seats)) throw new Error('seats phải là mảng');
  return {
    units: (units ?? []) as ParsedFile['units'],
    seats: (seats ?? []) as ParsedFile['seats'],
    ...(Array.isArray(labels) && { labels: labels as ParsedFile['labels'] }),
    ...(typeof width === 'number' && { width }),
    ...(typeof height === 'number' && { height }),
  };
}

function ImportPlanDialog({
  floor,
  currentImage,
  rooms,
  onClose,
}: {
  floor: Floor;
  currentImage: string;
  rooms: Room[];
  onClose: () => void;
}) {
  const toast = useToast();
  const queryClient = useQueryClient();
  const [image, setImage] = useState(currentImage);
  const [file, setFile] = useState<{ name: string; body: ParsedFile } | null>(null);
  const [seatRoom, setSeatRoom] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<FloorPlanImportResult | null>(null);
  const keyedRooms = rooms.filter((r) => r.planKey);

  const save = useMutation({
    mutationFn: () =>
      adminApi.importFloorPlan(floor.id, {
        ...(file?.body ?? { units: [], seats: [] }),
        ...(image.trim() && image.trim() !== currentImage && { image: image.trim() }),
        ...(seatRoom && { seatRoom }),
      }),
    onSuccess: (res) => {
      setResult(res);
      void queryClient.invalidateQueries({ queryKey: ['floors'] });
      void queryClient.invalidateQueries({ queryKey: queryKeys.buildings.all });
      void queryClient.invalidateQueries({ queryKey: ['rooms'] });
      toast.success(`Đã nhập sơ đồ ${floor.name}`);
    },
    onError: (err) => setError(errorMessage(err)),
  });

  const readFile = async (picked: File | undefined) => {
    setError(null);
    setFile(null);
    if (!picked) return;
    try {
      setFile({ name: picked.name, body: parsePlanFile(await picked.text()) });
    } catch (err) {
      setError(`Không đọc được ${picked.name}: ${err instanceof Error ? err.message : 'file hỏng'}`);
    }
  };

  return (
    <Dialog
      open
      onClose={onClose}
      title={`Nhập sơ đồ ${floor.name}`}
      description="Phòng được ghép theo mã sơ đồ (unit id trong file). Điểm ghế gán lần lượt cho ghế theo thứ tự mã ghế."
      footer={
        result ? (
          <Button onClick={onClose}>Xong</Button>
        ) : (
          <>
            <Button variant="ghost" onClick={onClose} disabled={save.isPending}>
              Hủy
            </Button>
            <Button type="submit" form="import-plan-form" loading={save.isPending}>
              Nhập sơ đồ
            </Button>
          </>
        )
      }
    >
      {result ? (
        <ImportReport result={result} />
      ) : (
        <form
          id="import-plan-form"
          noValidate
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            setError(null);
            if (!image.trim()) return setError('Nhập đường dẫn ảnh sơ đồ');
            if (!file && image.trim() === currentImage) return setError('Chọn file toạ độ hoặc đổi ảnh');
            save.mutate();
          }}
        >
          <FormAlert message={error} />
          <Field label="Ảnh sơ đồ" required hint="Đường dẫn trên web (vd. /webie-tower/floor_F03.webp) hoặc public_id Cloudinary. Ảnh gốc 2000 × 1250.">
            {(props) => <Input {...props} value={image} maxLength={255} placeholder="/webie-tower/floor_F03.webp" onChange={(e) => setImage(e.target.value)} />}
          </Field>
          <Field
            label="File toạ độ (.json)"
            hint={file ? `${file.name}: ${file.body.units?.length ?? 0} phòng, ${file.body.seats?.length ?? 0} ghế, ${file.body.labels?.length ?? 0} nhãn` : 'File data_Fxx.json do script Blender xuất ra.'}
          >
            {(props) => <Input {...props} type="file" accept=".json,application/json" onChange={(e) => void readFile(e.target.files?.[0])} />}
          </Field>
          {(file?.body.seats?.length ?? 0) > 0 && keyedRooms.length > 1 && (
            <Field label="Phòng nhận toạ độ ghế" hint="Bỏ trống khi tầng chỉ có một phòng có ghế.">
              {(props) => (
                <Select {...props} value={seatRoom} onChange={(e) => setSeatRoom(e.target.value)}>
                  <option value="">Tự chọn</option>
                  {keyedRooms.map((r) => (
                    <option key={r.id} value={r.planKey!}>
                      {r.name} ({r.planKey})
                    </option>
                  ))}
                </Select>
              )}
            </Field>
          )}
        </form>
      )}
    </Dialog>
  );
}

function ImportReport({ result }: { result: FloorPlanImportResult }) {
  const { rooms, seats } = result;
  const notes: string[] = [];
  if (rooms.unmatchedKeys.length) notes.push(`Không có phòng mang mã: ${rooms.unmatchedKeys.join(', ')}. Đặt "Mã sơ đồ" ở trang phòng rồi nhập lại.`);
  if (rooms.withoutShape.length) notes.push(`Phòng chưa có vùng trên ảnh: ${rooms.withoutShape.map((r) => r.name).join(', ')}.`);
  if (seats.extraPoints) notes.push(`File có nhiều hơn số ghế ${seats.extraPoints} điểm; các điểm thừa bị bỏ qua.`);
  if (seats.withoutPoint.length) notes.push(`Ghế chưa có điểm: ${seats.withoutPoint.join(', ')}.`);
  return (
    <div className="space-y-3 text-sm">
      <p className="text-ink">
        Đã gắn vùng cho {rooms.matched} phòng và điểm cho {seats.matched} ghế.
      </p>
      {notes.length > 0 ? (
        <ul className="list-disc space-y-1 pl-5 text-muted">
          {notes.map((note) => (
            <li key={note}>{note}</li>
          ))}
        </ul>
      ) : (
        <p className="text-muted">Mọi phòng và ghế trong file đều khớp.</p>
      )}
    </div>
  );
}
