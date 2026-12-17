'use client';

import { useState, type ReactNode } from 'react';
import { IconBuilding, IconCalendar, IconDashboard, IconLogout, IconUser, IconUsers } from '@/components/icons';
import { AppShell } from '@/components/layout/app-shell';
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  DateInput,
  Dialog,
  EmptyState,
  ErrorState,
  Field,
  Input,
  PageHeader,
  Pagination,
  PriceTag,
  Select,
  Skeleton,
  StatCard,
  StatusBadge,
  Table,
  Tabs,
  TBody,
  TD,
  TH,
  THead,
  TR,
  Textarea,
  useToast,
} from '@/components/ui';
import { formatVnd } from '@/lib/format';
import { BOOKING_STATUS, PAYMENT_STATUS, ROLE_LABELS, SEAT_STATUS, SLOT_STATUS, statusView } from '@/lib/status';

const NAV = [
  { href: '/dev/ui', label: 'Design system', icon: <IconDashboard />, exact: true },
  { href: '/admin/buildings', label: 'Tòa nhà', icon: <IconBuilding /> },
  { href: '/admin/bookings', label: 'Booking', icon: <IconCalendar /> },
  { href: '/admin/users', label: 'Người dùng', icon: <IconUsers /> },
  { href: '/account', label: 'Tài khoản', icon: <IconUser /> },
];

const COLORS = [
  { name: 'Tower Navy', token: 'navy', hex: '#1E3A5F', className: 'bg-navy text-white' },
  { name: 'Ink', token: 'ink', hex: '#0F172A', className: 'bg-ink text-white' },
  { name: 'Amber', token: 'amber', hex: '#F59E0B', className: 'bg-amber text-ink' },
  { name: 'Amber đậm', token: 'amber-deep', hex: '#B45309', className: 'bg-amber-deep text-white' },
  { name: 'Teal', token: 'teal', hex: '#0F766E', className: 'bg-teal text-white' },
  { name: 'Warm white', token: 'warm-white', hex: '#FAFAF7', className: 'bg-warm-white text-ink ring-1 ring-inset ring-line' },
];

const BOOKINGS = [
  { id: 1024, tenant: 'Nguyễn Văn An', place: 'Tầng 3 · Phòng Sky · Ghế A2', status: 'ACTIVE', amount: 1500000 },
  { id: 1025, tenant: 'Trần Thu Hà', place: 'Tầng 2 · Phòng Garden (nguyên phòng)', status: 'PENDING_PAYMENT', amount: 12000000 },
  { id: 1026, tenant: 'Lê Minh Quân', place: 'Tầng 3 · Phòng Sky · Ghế B1', status: 'HOLD', amount: 90000 },
  { id: 1019, tenant: 'Phạm Gia Bảo', place: 'Tầng 2 · Phòng Garden · Ghế C4', status: 'EXPIRED', amount: 420000 },
];

/** Sơ đồ ghế mẫu: dùng thử màu Trống / Giữ chỗ / Đã đặt. */
const SEAT_GRID: Array<keyof typeof SLOT_STATUS | null> = [
  'AVAILABLE', 'AVAILABLE', 'BOOKED', null, 'HELD', 'AVAILABLE',
  'BOOKED', 'AVAILABLE', 'AVAILABLE', null, 'BOOKED', 'BOOKED',
  'AVAILABLE', 'HELD', 'UNAVAILABLE', null, 'AVAILABLE', 'AVAILABLE',
];

const SEAT_CELL: Record<keyof typeof SLOT_STATUS, string> = {
  AVAILABLE: 'border-teal bg-teal-50 text-teal hover:bg-teal-100',
  HELD: 'border-amber bg-amber-100 text-amber-deep',
  BOOKED: 'border-navy bg-navy text-white',
  UNAVAILABLE: 'border-line bg-subtle text-muted line-through',
};

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-4">
      <h2 className="text-lg font-semibold text-navy">{title}</h2>
      {children}
    </section>
  );
}

export function UiGallery() {
  const toast = useToast();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [tab, setTab] = useState<'active' | 'pending' | 'past'>('active');
  const [page, setPage] = useState(1);
  const [date, setDate] = useState('');

  return (
    <AppShell
      nav={NAV}
      topbar={<Badge>{ROLE_LABELS.ADMIN}</Badge>}
      footer={
        <div className="flex items-center justify-between gap-2 text-sm">
          <div className="min-w-0">
            <p className="truncate font-medium">Quản trị viên</p>
            <p className="truncate text-xs text-white/60">admin@example.com</p>
          </div>
          <button type="button" className="rounded-md p-1.5 text-white/75 hover:bg-white/10" aria-label="Đăng xuất">
            <IconLogout />
          </button>
        </div>
      }
    >
      <PageHeader
        title="Design system"
        description="Màu, chữ và component nền theo moodboard. Trang này chỉ có khi chạy dev."
        actions={
          <>
            <Button variant="outline" onClick={() => toast.info('Đây là thông báo thông tin')}>
              Thử toast
            </Button>
            <Button onClick={() => setDialogOpen(true)}>Mở hộp thoại</Button>
          </>
        }
      />

      <div className="space-y-10">
        <Section title="Màu">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
            {COLORS.map((color) => (
              <div key={color.token} className={`flex h-28 flex-col justify-end rounded-card p-3 ${color.className}`}>
                <p className="text-sm font-semibold">{color.name}</p>
                <p className="text-xs opacity-80">
                  {color.hex} · {color.token}
                </p>
              </div>
            ))}
          </div>
        </Section>

        <Section title="Chữ">
          <Card>
            <CardBody className="space-y-2">
              <p className="font-display text-4xl font-semibold text-navy">Noto Serif · Tiêu đề</p>
              <p className="font-display text-2xl font-semibold text-navy">Không gian làm việc tin cậy</p>
              <p className="text-base">Noto Serif · Nội dung và giao diện (cùng font với Webie EMS). Đặt ghế theo ngày, tuần, tháng hoặc năm.</p>
              <p className="text-sm text-muted">Chữ phụ, ghi chú, mô tả ngắn.</p>
            </CardBody>
          </Card>
        </Section>

        <Section title="Nút">
          <div className="flex flex-wrap items-center gap-3">
            <Button>Đặt chỗ</Button>
            <Button variant="secondary">Lưu thay đổi</Button>
            <Button variant="outline">Xem chi tiết</Button>
            <Button variant="ghost">Bỏ qua</Button>
            <Button variant="danger">Hủy booking</Button>
            <Button loading>Đang thanh toán</Button>
            <Button disabled>Không khả dụng</Button>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Button size="sm">Nhỏ</Button>
            <Button size="md">Vừa</Button>
            <Button size="lg">Lớn</Button>
          </div>
        </Section>

        <Section title="Trạng thái">
          <div className="flex flex-wrap gap-2">
            {(['AVAILABLE', 'HELD', 'BOOKED', 'UNAVAILABLE'] as const).map((s) => (
              <StatusBadge key={s} status={SLOT_STATUS[s]} />
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            {Object.keys(BOOKING_STATUS).map((s) => (
              <StatusBadge key={s} status={statusView(BOOKING_STATUS, s)} />
            ))}
            {Object.keys(PAYMENT_STATUS).map((s) => (
              <StatusBadge key={`p-${s}`} status={statusView(PAYMENT_STATUS, s)} />
            ))}
            {Object.keys(SEAT_STATUS).map((s) => (
              <StatusBadge key={`s-${s}`} status={statusView(SEAT_STATUS, s)} />
            ))}
          </div>
          <Card className="max-w-md">
            <CardHeader title="Sơ đồ ghế mẫu" description="Phòng Sky · Tầng 3" />
            <CardBody>
              <div className="grid grid-cols-6 gap-2">
                {SEAT_GRID.map((state, index) =>
                  state ? (
                    <button
                      key={index}
                      type="button"
                      disabled={state !== 'AVAILABLE'}
                      title={SLOT_STATUS[state].label}
                      className={`aspect-square rounded-md border text-xs font-semibold ${SEAT_CELL[state]}`}
                    >
                      {String.fromCharCode(65 + Math.floor(index / 6))}
                      {(index % 6) + 1}
                    </button>
                  ) : (
                    <div key={index} aria-hidden="true" />
                  ),
                )}
              </div>
            </CardBody>
          </Card>
        </Section>

        <Section title="Số liệu">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Doanh thu tháng này" value={formatVnd(48500000)} hint="+12% so với tháng trước" />
            <StatCard label="Ghế đang thuê" value="86 / 120" hint="Tỷ lệ lấp đầy 72%" />
            <StatCard label="Đang giữ chỗ" value="7" />
            <StatCard label="Sắp hết hạn (7 ngày)" value="12" />
          </div>
        </Section>

        <Section title="Form">
          <Card className="max-w-2xl">
            <CardBody className="grid gap-4 sm:grid-cols-2">
              <Field label="Họ tên" required>
                {(props) => <Input {...props} placeholder="Nguyễn Văn A" />}
              </Field>
              <Field label="Email" error="Email không hợp lệ">
                {(props) => <Input {...props} type="email" defaultValue="abc@" />}
              </Field>
              <Field label="Kỳ thuê" hint="Giá tính theo bảng giá của phòng">
                {(props) => (
                  <Select {...props} defaultValue="MONTH">
                    <option value="DAY">Ngày</option>
                    <option value="WEEK">Tuần</option>
                    <option value="MONTH">Tháng</option>
                    <option value="YEAR">Năm</option>
                  </Select>
                )}
              </Field>
              <Field label="Ngày bắt đầu">{(props) => <DateInput {...props} value={date} onValueChange={setDate} />}</Field>
              <Field label="Ghi chú" className="sm:col-span-2">
                {(props) => <Textarea {...props} placeholder="Lý do hủy, yêu cầu thêm..." />}
              </Field>
              <div className="flex items-center justify-between sm:col-span-2">
                <span className="text-sm text-muted">
                  Tạm tính: <PriceTag amount={1500000} unit="MONTH" />
                </span>
                <Button onClick={() => toast.success('Đã giữ chỗ, vui lòng thanh toán trong 15 phút')}>Đặt chỗ</Button>
              </div>
            </CardBody>
          </Card>
        </Section>

        <Section title="Bảng và tab">
          <Tabs
            value={tab}
            onChange={setTab}
            items={[
              { value: 'active', label: 'Đang hoạt động' },
              { value: 'pending', label: 'Chờ thanh toán' },
              { value: 'past', label: 'Đã qua' },
            ]}
          />
          <Table>
            <THead>
              <tr>
                <TH>Mã</TH>
                <TH>Khách thuê</TH>
                <TH>Chỗ</TH>
                <TH>Trạng thái</TH>
                <TH className="text-right">Số tiền</TH>
              </tr>
            </THead>
            <TBody>
              {BOOKINGS.map((b) => (
                <TR key={b.id}>
                  <TD className="font-medium text-navy">#{b.id}</TD>
                  <TD>{b.tenant}</TD>
                  <TD className="text-muted">{b.place}</TD>
                  <TD>
                    <StatusBadge status={statusView(BOOKING_STATUS, b.status)} />
                  </TD>
                  <TD className="text-right">
                    <PriceTag amount={b.amount} />
                  </TD>
                </TR>
              ))}
            </TBody>
          </Table>
          <Pagination page={page} limit={20} total={87} onPageChange={setPage} />
        </Section>

        <Section title="Trạng thái rỗng, đang tải, lỗi">
          <div className="grid gap-4 lg:grid-cols-3">
            <EmptyState title="Chưa có booking nào" description="Chọn một tòa nhà để xem chỗ trống và đặt ghế." action={<Button size="sm">Xem tòa nhà</Button>} />
            <Card className="space-y-3 p-5">
              <Skeleton className="h-5 w-1/2" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-5/6" />
              <Skeleton className="h-24 w-full" />
            </Card>
            <div>
              <ErrorState message="Không tải được danh sách tòa nhà." onRetry={() => toast.error('Vẫn chưa kết nối được máy chủ')} />
            </div>
          </div>
        </Section>
      </div>

      <Dialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        title="Hủy booking #1025?"
        description="Chỗ sẽ được trả lại cho người khác đặt. Nếu đã thanh toán, quản lý tòa sẽ liên hệ hoàn tiền."
        footer={
          <>
            <Button variant="ghost" onClick={() => setDialogOpen(false)}>
              Giữ lại
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                setDialogOpen(false);
                toast.success('Đã hủy booking #1025');
              }}
            >
              Hủy booking
            </Button>
          </>
        }
      >
        <Field label="Lý do hủy">{(props) => <Textarea {...props} />}</Field>
      </Dialog>
    </AppShell>
  );
}
