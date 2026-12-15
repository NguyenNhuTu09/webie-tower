'use client';

import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useState } from 'react';
import { Button, Card, CardBody, CardHeader, EmptyState, ErrorState, Select, Skeleton, StatusBadge, Table, TBody, TD, TH, THead, TR } from '@/components/ui';
import { catalogApi, type Floor } from '@/lib/api';
import { ROOM_TYPE_LABEL } from '@/lib/plan';
import { queryKeys } from '@/lib/query-keys';
import { ROOM_STATUS, statusView } from '@/lib/status';
import { CreateRoomDialog } from './create-room-dialog';

/** Phòng của một tầng trong trang quản lý tòa; chọn tầng bằng ô chọn (đồng bộ với bảng tầng qua floorId). */
export function FloorRoomsCard({
  floors,
  floorId,
  onFloorChange,
  canManage,
}: {
  floors: Floor[];
  floorId: number | null;
  onFloorChange: (id: number) => void;
  canManage: boolean;
}) {
  const [createOpen, setCreateOpen] = useState(false);
  const floor = floors.find((f) => f.id === floorId) ?? null;
  const rooms = useQuery({
    queryKey: queryKeys.floors.rooms(floorId ?? 0),
    queryFn: ({ signal }) => catalogApi.listRooms(floorId!, signal),
    enabled: floorId !== null,
  });

  return (
    <Card>
      <CardHeader
        title="Phòng"
        description={floor ? `${floor.name} · ${floor.roomCount} phòng` : 'Thêm tầng trước để tạo phòng.'}
        actions={
          floors.length > 0 && (
            <div className="flex items-center gap-2">
              <div className="w-40"><Select aria-label="Chọn tầng" value={floorId ?? ''} onChange={(e) => onFloorChange(Number(e.target.value))}>
                {floors.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name}
                  </option>
                ))}
              </Select></div>
              {canManage && floor && (
                <Button size="sm" onClick={() => setCreateOpen(true)}>
                  Thêm phòng
                </Button>
              )}
            </div>
          )
        }
      />
      {!floor ? null : rooms.isPending ? (
        <CardBody>
          <Skeleton className="h-24 w-full" />
        </CardBody>
      ) : rooms.isError ? (
        <CardBody>
          <ErrorState message={rooms.error.message} onRetry={() => rooms.refetch()} />
        </CardBody>
      ) : rooms.data.length === 0 ? (
        <CardBody>
          <EmptyState title={`${floor.name} chưa có phòng`} description={canManage ? 'Thêm phòng, sau đó vẽ sơ đồ ghế và đặt giá.' : undefined} />
        </CardBody>
      ) : (
        <Table className="rounded-none border-0">
          <THead>
            <tr>
              <TH>Phòng</TH>
              <TH className="text-right">Ghế trống</TH>
              <TH>Nguyên phòng</TH>
              <TH>Trạng thái</TH>
            </tr>
          </THead>
          <TBody>
            {rooms.data.map((room) => (
              <TR key={room.id}>
                <TD>
                  <Link href={`/admin/rooms/${room.id}`} className="font-semibold text-navy hover:underline">
                    {room.name}
                  </Link>
                  <span className="block text-xs text-muted">
                    {ROOM_TYPE_LABEL[room.type]} · {room.layout ? `Lưới ${room.layout.rows} × ${room.layout.cols}` : room.planShape ? 'Có vùng trên ảnh' : 'Chưa có sơ đồ'}
                    {room.combines.length > 0 && ` · Gộp ${room.combines.length} phòng`}
                    {room.capacity > 0 && ` · sức chứa ${room.capacity}`}
                  </span>
                </TD>
                <TD className="text-right tabular-nums">
                  {room.availableSeatCount}
                  <span className="text-muted">/{room.seatCount}</span>
                </TD>
                <TD className="text-muted">{room.isWholeRentable ? 'Có cho thuê' : 'Không'}</TD>
                <TD>
                  <StatusBadge status={statusView(ROOM_STATUS, room.status)} />
                </TD>
              </TR>
            ))}
          </TBody>
        </Table>
      )}
      {createOpen && floor && <CreateRoomDialog floor={floor} onClose={() => setCreateOpen(false)} />}
    </Card>
  );
}
