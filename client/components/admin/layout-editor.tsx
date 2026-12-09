'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { Button, Card, CardBody, CardHeader, Field, Input, Select, useToast } from '@/components/ui';
import { adminApi, errorMessage, type Prices, type RoomDetail, type SeatStatus } from '@/lib/api';
import {
  addSeat,
  draftFromRoom,
  EMPTY_PRICES,
  layoutIssues,
  MAX_GRID_SIZE,
  removeSeat,
  resizeGrid,
  rowLabel,
  sameLayout,
  seatAt,
  toLayoutBody,
  updateSeat,
  type DraftSeat,
  type LayoutDraft,
} from '@/lib/admin/layout';
import { cn } from '@/lib/cn';
import { formatVnd } from '@/lib/format';
import { queryKeys } from '@/lib/query-keys';
import { SEAT_STATUS } from '@/lib/status';
import { PricesFields } from './prices-fields';

const SEAT_TONE: Record<SeatStatus, string> = {
  AVAILABLE: 'border-teal/60 bg-teal-50 text-teal',
  MAINTENANCE: 'border-line bg-subtle text-muted',
  DISABLED: 'border-line bg-subtle text-muted line-through',
};

/**
 * Trình vẽ sơ đồ lưới: bấm ô trống để thêm ghế, bấm ghế để sửa / dời / xóa.
 * Mọi thay đổi nằm trong bản nháp, lưu một lần bằng PUT /rooms/:id/layout.
 * Sửa một ghế khi sơ đồ chưa có thay đổi nào thì lưu ngay bằng PATCH /seats/:id.
 */
export function LayoutEditor({ room, canManage }: { room: RoomDetail; canManage: boolean }) {
  const toast = useToast();
  const queryClient = useQueryClient();
  const base = useMemo(() => draftFromRoom(room), [room]);
  const [draft, setDraft] = useState<LayoutDraft>(base);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [moving, setMoving] = useState(false);
  const [size, setSize] = useState({ rows: base.rows, cols: base.cols });
  const [sizeError, setSizeError] = useState<string | null>(null);
  // Giá cho ghế mới: lấy theo ghế đầu tiên đang có, chưa có ghế thì để trống
  const [newSeatPrices, setNewSeatPrices] = useState<Prices>(() => room.seats[0]?.prices ?? EMPTY_PRICES);

  const dirty = !sameLayout(base, draft);
  const issues = layoutIssues(draft);
  const selected = draft.seats.find((s) => s.key === selectedKey) ?? null;

  function onSaved(saved: RoomDetail) {
    queryClient.setQueryData(queryKeys.rooms.detail(room.id), saved);
    void queryClient.invalidateQueries({ queryKey: ['rooms'] });
    void queryClient.invalidateQueries({ queryKey: ['floors'] });
    void queryClient.invalidateQueries({ queryKey: queryKeys.buildings.all });
    const next = draftFromRoom(saved);
    setDraft(next);
    setSize({ rows: next.rows, cols: next.cols });
    // Giữ ô đang chọn nếu ghế vẫn còn (ghế mới được backend cấp id nên tìm theo vị trí)
    const at = selected ? seatAt(next, selected.posX, selected.posY) : undefined;
    setSelectedKey(at?.key ?? null);
  }

  const save = useMutation({
    mutationFn: () => adminApi.saveLayout(room.id, toLayoutBody(draft)),
    onSuccess: (saved) => {
      onSaved(saved);
      toast.success(`Đã lưu sơ đồ: ${saved.seats.length} ghế`);
    },
    onError: (err) => toast.error(errorMessage(err)),
  });

  function clickCell(x: number, y: number) {
    if (!canManage) return;
    const seat = seatAt(draft, x, y);
    if (moving && selected) {
      if (!seat) setDraft(updateSeat(draft, selected.key, { posX: x, posY: y }));
      setMoving(false);
      return;
    }
    if (seat) {
      setSelectedKey(seat.key === selectedKey ? null : seat.key);
      return;
    }
    const added = addSeat(draft, x, y, newSeatPrices);
    setDraft(added.draft);
    setSelectedKey(added.seat.key);
  }

  function applySize() {
    const result = resizeGrid(draft, size.rows, size.cols);
    if ('error' in result) return setSizeError(result.error);
    setSizeError(null);
    setDraft(result.draft);
  }

  function fillEmpty() {
    // Thêm ghế vào mọi ô trống: nhanh cho phòng open space
    let next = draft;
    for (let y = 0; y < draft.rows; y++) {
      for (let x = 0; x < draft.cols; x++) {
        if (!seatAt(next, x, y)) next = addSeat(next, x, y, newSeatPrices).draft;
      }
    }
    setDraft(next);
  }

  const emptyCells = draft.rows * draft.cols - draft.seats.length;

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader
          title="Sơ đồ ghế"
          description={`${draft.seats.length} ghế trên lưới ${draft.rows} hàng × ${draft.cols} cột${dirty ? ' · có thay đổi chưa lưu' : ''}`}
          actions={
            canManage && (
              <div className="flex items-end gap-2">
                <div className="w-20"><Input aria-label="Số hàng" type="number" min={1} max={MAX_GRID_SIZE} value={size.rows} onChange={(e) => setSize({ ...size, rows: Number(e.target.value) })} /></div>
                <span className="pb-2.5 text-muted">×</span>
                <div className="w-20"><Input aria-label="Số cột" type="number" min={1} max={MAX_GRID_SIZE} value={size.cols} onChange={(e) => setSize({ ...size, cols: Number(e.target.value) })} /></div>
                <Button size="sm" variant="outline" onClick={applySize} disabled={size.rows === draft.rows && size.cols === draft.cols}>
                  Đổi lưới
                </Button>
              </div>
            )
          }
        />
        <CardBody className="space-y-4">
          {sizeError && <p role="alert" className="text-sm text-danger">{sizeError}</p>}
          {canManage && (
            <p className="text-sm text-muted">
              {moving && selected
                ? `Bấm một ô trống để dời ghế ${selected.code} tới đó, hoặc bấm lại ghế để hủy.`
                : 'Bấm ô trống để thêm ghế, bấm ghế để sửa, dời hoặc xóa.'}
            </p>
          )}
          <EditorGrid draft={draft} selectedKey={selectedKey} moving={moving} canManage={canManage} onCellClick={clickCell} />
          <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-ink/80">
            <Legend className="border-teal/60 bg-teal-50" label="Hoạt động" />
            <Legend className="border-line bg-subtle" label="Bảo trì / Ngừng" />
            <Legend className="border-dashed border-navy bg-white" label="Ghế mới, chưa lưu" />
            <Legend className="border-2 border-ink bg-white" label="Đang chọn" />
          </ul>
        </CardBody>
        {canManage && (
          <div className="flex flex-wrap lg:sticky lg:bottom-0 items-center justify-between gap-3 rounded-b-card border-t border-line bg-warm-white/95 px-5 py-3 backdrop-blur">
            <div className="min-w-0 text-sm">
              {issues.length > 0 ? (
                <p role="alert" className="text-danger">{issues[0]}{issues.length > 1 && ` (và ${issues.length - 1} lỗi khác)`}</p>
              ) : dirty ? (
                <p className="text-amber-deep">Sơ đồ có thay đổi chưa lưu.</p>
              ) : (
                <p className="text-muted">Sơ đồ đã lưu.</p>
              )}
            </div>
            <div className="flex gap-2">
              {emptyCells > 0 && (
                <Button size="sm" variant="ghost" onClick={fillEmpty}>
                  Lấp đầy ô trống
                </Button>
              )}
              {dirty && (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setDraft(base);
                    setSize({ rows: base.rows, cols: base.cols });
                    setSelectedKey(null);
                    setMoving(false);
                  }}
                >
                  Hoàn tác
                </Button>
              )}
              <Button size="sm" loading={save.isPending} disabled={!dirty || issues.length > 0} onClick={() => save.mutate()}>
                Lưu sơ đồ
              </Button>
            </div>
          </div>
        )}
      </Card>

      {canManage && (
        <div className="grid gap-6 xl:grid-cols-2">
          {selected ? (
            <SeatPanel
              key={selected.key}
              room={room}
              seat={selected}
              layoutDirty={dirty}
              moving={moving}
              onMove={() => setMoving((m) => !m)}
              onApply={(changes) => setDraft(updateSeat(draft, selected.key, changes))}
              onRemove={() => {
                setDraft(removeSeat(draft, selected.key));
                setSelectedKey(null);
                setMoving(false);
              }}
              onSaved={onSaved}
            />
          ) : (
            <Card>
              <CardHeader title="Ghế" />
              <CardBody className="text-sm text-muted">Chọn một ghế trên sơ đồ để sửa mã, trạng thái và giá riêng.</CardBody>
            </Card>
          )}
          <Card>
            <CardHeader title="Giá cho ghế mới" description="Áp cho ghế thêm từ giờ. Mỗi ghế có thể có giá riêng." />
            <CardBody className="space-y-4">
              <PricesFields value={newSeatPrices} onChange={setNewSeatPrices} idPrefix="Ghế mới" />
              <div className="flex justify-end">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={draft.seats.length === 0}
                  onClick={() => setDraft({ ...draft, seats: draft.seats.map((s) => ({ ...s, prices: { ...newSeatPrices } })) })}
                >
                  Áp dụng cho tất cả {draft.seats.length} ghế
                </Button>
              </div>
            </CardBody>
          </Card>
        </div>
      )}
    </div>
  );
}

function Legend({ className, label }: { className: string; label: string }) {
  return (
    <li className="flex items-center gap-1.5">
      <span aria-hidden="true" className={cn('size-3.5 rounded border', className)} />
      {label}
    </li>
  );
}

function EditorGrid({
  draft,
  selectedKey,
  moving,
  canManage,
  onCellClick,
}: {
  draft: LayoutDraft;
  selectedKey: string | null;
  moving: boolean;
  canManage: boolean;
  onCellClick: (x: number, y: number) => void;
}) {
  return (
    <div className="overflow-x-auto pb-1">
      <div
        role="grid"
        aria-label="Trình vẽ sơ đồ ghế"
        className="grid w-full gap-1.5"
        style={{ gridTemplateColumns: `1.5rem repeat(${draft.cols}, minmax(2.75rem, 1fr))`, maxWidth: `${draft.cols * 5 + 1.5}rem` }}
      >
        <span aria-hidden="true" />
        {Array.from({ length: draft.cols }, (_, x) => (
          <span key={`c${x}`} aria-hidden="true" className="text-center text-xs text-muted">
            {x + 1}
          </span>
        ))}
        {Array.from({ length: draft.rows }, (_, y) => (
          <Row key={y} y={y} draft={draft} selectedKey={selectedKey} moving={moving} canManage={canManage} onCellClick={onCellClick} />
        ))}
      </div>
    </div>
  );
}

function Row({
  y,
  draft,
  selectedKey,
  moving,
  canManage,
  onCellClick,
}: {
  y: number;
  draft: LayoutDraft;
  selectedKey: string | null;
  moving: boolean;
  canManage: boolean;
  onCellClick: (x: number, y: number) => void;
}) {
  return (
    <>
      <span aria-hidden="true" className="flex items-center justify-center text-xs text-muted">
        {rowLabel(y)}
      </span>
      {Array.from({ length: draft.cols }, (_, x) => {
        const seat = seatAt(draft, x, y);
        const position = `hàng ${y + 1}, cột ${x + 1}`;
        if (!seat) {
          return (
            <button
              key={x}
              type="button"
              role="gridcell"
              disabled={!canManage}
              aria-label={moving ? `Dời tới ô ${position}` : `Thêm ghế ở ô ${position}`}
              onClick={() => onCellClick(x, y)}
              className={cn(
                'group flex aspect-square items-center justify-center rounded-md border border-dashed text-muted transition-colors',
                moving ? 'border-amber bg-amber-50 hover:bg-amber-100' : 'border-line/70 hover:border-navy hover:bg-navy-50',
                'disabled:cursor-default disabled:hover:border-line/70 disabled:hover:bg-transparent',
              )}
            >
              {canManage && <span aria-hidden="true" className="text-lg leading-none opacity-0 group-hover:opacity-100">+</span>}
            </button>
          );
        }
        const isSelected = seat.key === selectedKey;
        return (
          <button
            key={x}
            type="button"
            role="gridcell"
            aria-selected={isSelected}
            aria-label={`Ghế ${seat.code}, ${SEAT_STATUS[seat.status].label}, ${position}`}
            title={`${seat.code} · ${SEAT_STATUS[seat.status].label}${seat.prices.day ? ` · ${formatVnd(seat.prices.day)}/ngày` : ''}`}
            disabled={!canManage}
            onClick={() => onCellClick(x, y)}
            className={cn(
              'flex aspect-square items-center justify-center rounded-md border px-0.5 text-[11px] font-semibold leading-tight transition-colors disabled:cursor-default',
              SEAT_TONE[seat.status],
              seat.id === undefined && 'border-dashed border-navy bg-white text-navy',
              isSelected && 'border-2 border-ink ring-2 ring-amber/60',
            )}
          >
            <span className="truncate">{seat.code}</span>
          </button>
        );
      })}
    </>
  );
}

function SeatPanel({
  room,
  seat,
  layoutDirty,
  moving,
  onMove,
  onApply,
  onRemove,
  onSaved,
}: {
  room: RoomDetail;
  seat: DraftSeat;
  layoutDirty: boolean;
  moving: boolean;
  onMove: () => void;
  onApply: (changes: Pick<DraftSeat, 'code' | 'status' | 'prices'>) => void;
  onRemove: () => void;
  onSaved: (room: RoomDetail) => void;
}) {
  const toast = useToast();
  const [code, setCode] = useState(seat.code);
  const [status, setStatus] = useState<SeatStatus>(seat.status);
  const [prices, setPrices] = useState<Prices>(seat.prices);
  const changed = code !== seat.code || status !== seat.status || JSON.stringify(prices) !== JSON.stringify(seat.prices);
  // Ghế đã lưu và sơ đồ chưa đổi gì khác: lưu thẳng ghế này. Còn lại: đưa vào bản nháp.
  const direct = seat.id !== undefined && !layoutDirty;

  const patch = useMutation({
    mutationFn: () => adminApi.updateSeat(seat.id!, { code: code.trim(), status, prices }),
    onSuccess: (updated) => {
      onSaved({ ...room, seats: room.seats.map((s) => (s.id === updated.id ? { ...s, ...updated } : s)) });
      toast.success(`Đã lưu ghế ${updated.code}`);
    },
    onError: (err) => toast.error(errorMessage(err)),
  });

  return (
    <Card>
      <CardHeader
        title={`Ghế ${seat.code}`}
        description={`Hàng ${rowLabel(seat.posY)}, cột ${seat.posX + 1}${seat.id === undefined ? ' · chưa lưu' : ''}`}
        actions={
          <div className="flex gap-2">
            <Button size="sm" variant={moving ? 'primary' : 'outline'} onClick={onMove}>
              {moving ? 'Hủy dời' : 'Dời ghế'}
            </Button>
            <Button size="sm" variant="ghost" className="text-danger hover:bg-danger-50" onClick={onRemove}>
              Xóa ghế
            </Button>
          </div>
        }
      />
      <CardBody className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Mã ghế" hint="Chữ, số, . - _">
            {(props) => <Input {...props} value={code} maxLength={20} onChange={(e) => setCode(e.target.value)} />}
          </Field>
          <Field label="Trạng thái ghế">
            {(props) => (
              <Select {...props} value={status} onChange={(e) => setStatus(e.target.value as SeatStatus)}>
                <option value="AVAILABLE">Hoạt động</option>
                <option value="MAINTENANCE">Bảo trì</option>
                <option value="DISABLED">Ngừng sử dụng</option>
              </Select>
            )}
          </Field>
        </div>
        <PricesFields value={prices} onChange={setPrices} idPrefix="Giá ghế" />
        {seat.id !== undefined && (
          <p className="text-xs text-muted">Ghế đã có booking không xóa được; khi lưu sơ đồ, backend sẽ báo lỗi. Hãy chuyển sang Ngừng sử dụng.</p>
        )}
        <div className="flex justify-end">
          <Button
            size="sm"
            variant="secondary"
            disabled={!changed}
            loading={patch.isPending}
            onClick={() => (direct ? patch.mutate() : onApply({ code, status, prices }))}
          >
            {direct ? 'Lưu ghế' : 'Áp dụng vào sơ đồ'}
          </Button>
        </div>
      </CardBody>
    </Card>
  );
}
