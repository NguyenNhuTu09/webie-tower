'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useState } from 'react';
import { FormAlert } from '@/components/auth/form-alert';
import { Button, Card, CardBody, CardHeader, Skeleton, useToast } from '@/components/ui';
import { adminApi, ApiError, catalogApi, errorMessage, type RoomDetail } from '@/lib/api';
import { ROOM_TYPE_LABEL } from '@/lib/plan';
import { queryKeys } from '@/lib/query-keys';

const COMBINE_ERRORS: Record<string, string> = {
  COMBINE_INVALID: 'Phòng con phải là phòng khác, cùng tầng.',
  COMBINE_NESTED: 'Chỉ gộp một cấp: phòng con không được là phòng gộp, và phòng gộp không nằm trong phòng gộp khác.',
  COMBINE_HAS_OVERLAP: 'Phòng này và một phòng con đang có booking trùng giờ. Xử lý các booking đó trước khi gộp.',
};

function sameIds(a: number[], b: number[]): boolean {
  return a.length === b.length && a.every((id, i) => id === b[i]);
}

/**
 * Phòng gộp (vd. hội trường tầng 7 = 3 phòng họp khi mở vách di động): chọn các phòng con cùng tầng.
 * Đặt phòng gộp thì khóa các phòng con và ngược lại.
 */
export function RoomCombinesCard({ room, canManage }: { room: RoomDetail; canManage: boolean }) {
  const toast = useToast();
  const queryClient = useQueryClient();
  const rooms = useQuery({
    queryKey: queryKeys.floors.rooms(room.floor.id),
    queryFn: ({ signal }) => catalogApi.listRooms(room.floor.id, signal),
  });
  const [selected, setSelected] = useState<number[]>(room.combines);
  const [error, setError] = useState<string | null>(null);

  const save = useMutation({
    mutationFn: () => adminApi.updateRoom(room.id, { combines: selected }),
    onSuccess: (updated) => {
      queryClient.setQueryData(queryKeys.rooms.detail(room.id), updated);
      void queryClient.invalidateQueries({ queryKey: ['floors'] });
      void queryClient.invalidateQueries({ queryKey: ['rooms'] });
      toast.success(selected.length ? 'Đã lưu phòng gộp' : 'Đã bỏ gộp phòng');
    },
    onError: (err) => setError((err instanceof ApiError && err.errorCode && COMBINE_ERRORS[err.errorCode]) || errorMessage(err)),
  });

  const others = (rooms.data ?? []).filter((r) => r.id !== room.id);
  const byId = new Map(others.map((r) => [r.id, r]));
  const parents = room.combinedIn.map((id) => byId.get(id)).filter((r) => r !== undefined);

  return (
    <Card>
      <CardHeader title="Phòng gộp" description="Gộp các phòng cùng tầng thành một chỗ đặt lớn hơn, như hội trường khi mở vách di động." />
      <CardBody className="space-y-3 text-sm">
        {rooms.isPending ? (
          <Skeleton className="h-24 w-full" />
        ) : parents.length > 0 ? (
          <p className="text-muted">
            Phòng này nằm trong{' '}
            {parents.map((p, i) => (
              <span key={p.id}>
                {i > 0 && ', '}
                <Link href={`/admin/rooms/${p.id}`} className="font-medium text-navy hover:underline">
                  {p.name}
                </Link>
              </span>
            ))}
            . Khi phòng gộp có người đặt thì phòng này cũng bận, và ngược lại.
          </p>
        ) : others.length === 0 ? (
          <p className="text-muted">Tầng này chưa có phòng nào khác để gộp.</p>
        ) : (
          <form
            className="space-y-3"
            onSubmit={(event) => {
              event.preventDefault();
              setError(null);
              save.mutate();
            }}
          >
            <FormAlert message={error} />
            <fieldset disabled={!canManage} className="space-y-2">
              <legend className="mb-2 text-muted">Phòng con của {room.name}</legend>
              {others.map((r) => {
                const isHall = r.combines.length > 0;
                return (
                  <label key={r.id} className="flex items-center gap-3 rounded-control border border-line px-3 py-2">
                    <input
                      type="checkbox"
                      className="size-4 accent-navy"
                      checked={selected.includes(r.id)}
                      disabled={isHall}
                      onChange={(e) =>
                        setSelected((prev) => (e.target.checked ? [...prev, r.id] : prev.filter((x) => x !== r.id)).sort((a, b) => a - b))
                      }
                    />
                    <span className="flex-1">
                      <span className="font-medium text-ink">{r.name}</span>
                      <span className="block text-xs text-muted">
                        {ROOM_TYPE_LABEL[r.type]} · {r.capacity} chỗ{isHall ? ' · đã là phòng gộp' : ''}
                      </span>
                    </span>
                  </label>
                );
              })}
            </fieldset>
            {canManage && (
              <div className="flex justify-end">
                <Button type="submit" variant="secondary" loading={save.isPending} disabled={sameIds(selected, room.combines)}>
                  Lưu phòng gộp
                </Button>
              </div>
            )}
          </form>
        )}
      </CardBody>
    </Card>
  );
}
