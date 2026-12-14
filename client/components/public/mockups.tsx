import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

/**
 * Hình minh họa giao diện thật của Webie Tower, vẽ bằng HTML/CSS cho các khối giới thiệu
 * (kiểu thẻ có ảnh chụp sản phẩm). Không phải dữ liệu thật: mỗi khung là role="img" có mô tả,
 * chữ bên trong ẩn với trình đọc màn hình.
 */

function Frame({ label, className, children }: { label: string; className?: string; children: ReactNode }) {
  return (
    <div role="img" aria-label={label} className={cn('rounded-xl border border-line bg-white p-4 text-ink shadow-card select-none', className)}>
      <div aria-hidden="true">{children}</div>
    </div>
  );
}

type Cell = 'f' | 'h' | 'b' | 'x' | '-' | 's';
const CELL_CLASS: Record<Cell, string> = {
  f: 'border-teal/60 bg-teal-50',
  h: 'border-amber bg-amber-100',
  b: 'border-navy bg-navy',
  x: 'border-line bg-subtle',
  '-': 'border-dashed border-line/60',
  s: 'border-[3px] border-ink bg-teal-100',
};

const SEAT_ROWS: Cell[][] = [
  ['f', 'f', 'b', 'b', '-', 'f'],
  ['h', 'f', 'b', 'f', '-', 'f'],
  ['-', '-', '-', '-', '-', '-'],
  ['f', 's', 'f', 'b', '-', 'h'],
  ['b', 'f', 'f', 'b', '-', 'x'],
];

/** Sơ đồ ghế thu nhỏ với ghế đang chọn và bảng giá tạm tính. */
export function MockSeatMap({ className, withQuote = true }: { className?: string; withQuote?: boolean }) {
  return (
    <Frame label="Minh họa sơ đồ ghế: ghế trống màu xanh, đang giữ màu vàng, đã thuê màu xanh đậm, ghế B-02 đang được chọn" className={className}>
      <div className="mb-3 flex items-center justify-between text-xs">
        <span className="font-semibold text-navy">Open Space A · Tầng 1</span>
        <span className="text-muted">15/01 → 14/02</span>
      </div>
      <div className="grid grid-cols-6 gap-1.5">
        {SEAT_ROWS.flat().map((cell, i) => (
          <span key={i} className={cn('relative aspect-square rounded-md border', CELL_CLASS[cell])}>
            {cell === 's' && <span className="absolute -top-1 -right-1 size-2.5 rounded-full bg-ink" />}
          </span>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-muted">
        <Legend tone="border-teal/60 bg-teal-50" label="Trống" />
        <Legend tone="border-amber bg-amber-100" label="Giữ chỗ" />
        <Legend tone="border-navy bg-navy" label="Đã đặt" />
      </div>
      {withQuote && (
        <div className="mt-3 flex items-center justify-between gap-3 rounded-lg bg-warm-white px-3 py-2">
          <div className="text-xs">
            <p className="font-semibold">Ghế B-02 · 1 tháng</p>
            <p className="text-muted">1.800.000 ₫/tháng</p>
          </div>
          <span className="rounded-md bg-amber px-2.5 py-1.5 text-xs font-semibold text-ink">Giữ chỗ</span>
        </div>
      )}
    </Frame>
  );
}

function Legend({ tone, label }: { tone: string; label: string }) {
  return (
    <span className="flex items-center gap-1">
      <span className={cn('size-2.5 rounded-sm border', tone)} />
      {label}
    </span>
  );
}

/** Thẻ giữ chỗ với đồng hồ đếm ngược và nút thanh toán. */
export function MockHold({ className }: { className?: string }) {
  return (
    <Frame label="Minh họa thẻ giữ chỗ: còn 14 phút 32 giây để thanh toán 1.800.000 đồng" className={className}>
      <div className="flex items-center justify-between">
        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-deep">Giữ chỗ</span>
        <span className="text-[11px] text-muted">Booking #128</span>
      </div>
      <p className="mt-3 text-xs text-muted">Còn lại để thanh toán</p>
      <p className="font-display text-3xl font-semibold text-navy tabular-nums">14:32</p>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-amber-100">
        <div className="h-full w-[97%] rounded-full bg-amber" />
      </div>
      <div className="mt-4 space-y-1 text-xs">
        <Row k="Ghế" v="B-02 · Open Space A" />
        <Row k="Thời gian" v="15/01 – 14/02" />
      </div>
      <div className="mt-4 rounded-lg bg-amber py-2 text-center text-xs font-semibold text-ink">Thanh toán 1.800.000 ₫</div>
      <p className="mt-2 text-center text-[11px] text-muted">Hủy giữ chỗ</p>
    </Frame>
  );
}

function Row({ k, v, strong }: { k: string; v: string; strong?: boolean }) {
  return (
    <div className="flex justify-between gap-3">
      <span className="text-muted">{k}</span>
      <span className={cn('text-right', strong ? 'font-semibold text-ink' : 'text-ink/80')}>{v}</span>
    </div>
  );
}

/** Hóa đơn in được. */
export function MockInvoice({ className }: { className?: string }) {
  return (
    <Frame label="Minh họa hóa đơn thuê ghế đã thanh toán" className={className}>
      <div className="flex items-start justify-between border-b border-line pb-3">
        <div>
          <p className="font-display text-sm font-semibold text-navy">Hóa đơn</p>
          <p className="text-[11px] text-muted">Số WT-000128 · 15/01</p>
        </div>
        <span className="rounded-full bg-teal-50 px-2 py-0.5 text-[11px] font-semibold text-teal">Đã thanh toán</span>
      </div>
      <div className="space-y-1.5 py-3 text-xs">
        <Row k="Ghế B-02, Open Space A" v="1.800.000 ₫" />
        <Row k="1 tháng × 1.800.000 ₫" v="" />
      </div>
      <div className="border-t border-line pt-2 text-xs">
        <Row k="Tổng cộng" v="1.800.000 ₫" strong />
      </div>
      <div className="mt-3 flex gap-2">
        <span className="rounded-md border border-navy-200 px-2 py-1 text-[11px] font-semibold text-navy">In hóa đơn</span>
        <span className="rounded-md border border-line px-2 py-1 text-[11px] text-muted">Lưu PDF</span>
      </div>
    </Frame>
  );
}

/** Gia hạn: kỳ hiện tại và kỳ nối tiếp trên một trục thời gian. */
export function MockRenew({ className }: { className?: string }) {
  return (
    <Frame label="Minh họa gia hạn: kỳ mới nối tiếp ngay sau kỳ hiện tại, giữ nguyên ghế" className={className}>
      <p className="text-xs font-semibold text-navy">Ghế B-02 · gia hạn 1 tháng</p>
      <div className="mt-3 flex h-7 overflow-hidden rounded-md text-[11px] font-semibold">
        <span className="flex flex-1 items-center bg-navy px-2 text-white">15/01 – 14/02</span>
        <span className="flex flex-1 items-center border-2 border-dashed border-amber bg-amber-50 px-2 text-amber-deep">15/02 – 14/03</span>
      </div>
      <div className="mt-1.5 flex justify-between text-[11px] text-muted">
        <span>Đang thuê</span>
        <span>Kỳ mới, cùng ghế</span>
      </div>
    </Frame>
  );
}

/** Dashboard doanh thu cho quản lý. */
export function MockDashboard({ className }: { className?: string }) {
  const bars = [38, 52, 47, 61, 58, 72, 66, 80, 74, 88, 83, 95];
  return (
    <Frame label="Minh họa bảng điều khiển: doanh thu 12 tháng, tỉ lệ lấp đầy và số booking đang thuê" className={className}>
      <div className="grid grid-cols-3 gap-2">
        <Kpi label="Doanh thu tháng" value="86,4 tr" />
        <Kpi label="Lấp đầy" value="78%" />
        <Kpi label="Đang thuê" value="42" />
      </div>
      <div className="mt-4 flex h-28 items-end gap-1.5">
        {bars.map((h, i) => (
          <span key={i} className={cn('flex-1 rounded-t-sm', i === bars.length - 1 ? 'bg-amber' : 'bg-navy-200')} style={{ height: `${h}%` }} />
        ))}
      </div>
      <div className="mt-1 flex justify-between text-[10px] text-muted">
        <span>T1</span>
        <span>T6</span>
        <span>T12</span>
      </div>
    </Frame>
  );
}

function Kpi({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-warm-white px-2 py-1.5">
      <p className="text-[10px] text-muted">{label}</p>
      <p className="font-display text-base font-semibold text-navy tabular-nums">{value}</p>
    </div>
  );
}

/** Danh sách khách thuê của một tòa. */
export function MockTenants({ className }: { className?: string }) {
  const rows = [
    { name: 'Trần Minh', seat: 'A-04', until: '14/02', tone: 'bg-navy-50 text-navy', status: 'Đang thuê' },
    { name: 'Nguyễn Hà', seat: 'Phòng 201', until: '31/03', tone: 'bg-navy-50 text-navy', status: 'Đang thuê' },
    { name: 'Lê Quân', seat: 'B-02', until: '—', tone: 'bg-amber-100 text-amber-deep', status: 'Giữ chỗ' },
  ];
  return (
    <Frame label="Minh họa danh sách khách thuê của tòa nhà với chỗ ngồi và ngày hết hạn" className={className}>
      <p className="mb-2 text-xs font-semibold text-navy">Khách thuê · Webie Tower</p>
      <div className="divide-y divide-line text-xs">
        {rows.map((r) => (
          <div key={r.name} className="flex items-center gap-2 py-2">
            <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-navy text-[10px] font-semibold text-white">{r.name.split(' ').pop()![0]}</span>
            <span className="min-w-0 flex-1 truncate font-medium">{r.name}</span>
            <span className="w-16 text-muted">{r.seat}</span>
            <span className="w-10 text-muted tabular-nums">{r.until}</span>
            <span className={cn('rounded-full px-1.5 py-0.5 text-[10px] font-semibold', r.tone)}>{r.status}</span>
          </div>
        ))}
      </div>
    </Frame>
  );
}

/** Trình vẽ sơ đồ phòng của quản lý. */
export function MockLayoutEditor({ className }: { className?: string }) {
  const grid: Cell[] = ['f', 'f', 'f', '-', 'f', 'f', 'f', 'x', 'f', '-', 'f', 'f', '-', '-', '-', '-', '-', '-', 'f', 'f', 'f', '-', 'f', '-'];
  return (
    <Frame label="Minh họa trình vẽ sơ đồ phòng: lưới 6 cột, thêm hoặc bỏ ghế bằng cách bấm vào ô" className={className}>
      <div className="mb-3 flex items-center gap-1.5 text-[11px]">
        <span className="rounded-md bg-navy px-2 py-1 font-semibold text-white">Thêm ghế</span>
        <span className="rounded-md border border-line px-2 py-1 text-muted">Xóa</span>
        <span className="rounded-md border border-line px-2 py-1 text-muted">Bảo trì</span>
        <span className="ml-auto text-muted">6 × 4</span>
      </div>
      <div className="grid grid-cols-6 gap-1.5">
        {grid.map((cell, i) => (
          <span key={i} className={cn('aspect-square rounded-md border', CELL_CLASS[cell], i === 21 && 'border-2 border-amber bg-amber-50')} />
        ))}
      </div>
      <div className="mt-3 flex items-center justify-between text-[11px]">
        <span className="text-muted">13 ghế · 1 bảo trì</span>
        <span className="rounded-md bg-amber px-2 py-1 font-semibold text-ink">Lưu sơ đồ</span>
      </div>
    </Frame>
  );
}

/** Bảng giá 4 kỳ của một ghế hoặc phòng. */
export function MockPriceEditor({ className }: { className?: string }) {
  const prices = [
    ['Ngày', '100.000'],
    ['Tuần', '500.000'],
    ['Tháng', '1.800.000'],
    ['Năm', '19.000.000'],
  ];
  return (
    <Frame label="Minh họa bảng giá theo ngày, tuần, tháng, năm của một ghế" className={className}>
      <p className="mb-2 text-xs font-semibold text-navy">Giá ghế · Open Space A</p>
      <div className="grid grid-cols-2 gap-2">
        {prices.map(([k, v]) => (
          <div key={k} className="rounded-lg border border-line px-2.5 py-1.5">
            <p className="text-[10px] text-muted">{k}</p>
            <p className="text-sm font-semibold tabular-nums">{v} ₫</p>
          </div>
        ))}
      </div>
    </Frame>
  );
}
