import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { MockPriceEditor } from '@/components/public/mockups';
import { CONTAINER, ClosingCta, FaqList, PageIntro, PhotoBand, SectionHeading } from '@/components/public/sections';
import { PHOTOS } from '@/lib/media';
import { Reveal } from '@/components/reveal';
import { buttonClass, Skeleton } from '@/components/ui';
import { cn } from '@/lib/cn';
import { formatVnd } from '@/lib/format';
import { MAX_PERIOD_COUNT } from '@/lib/period';
import { getPriceRows, lowestOf, type PriceRow } from '@/lib/pricing';
import { FAQ_GROUPS, HOLD_MINUTES } from '@/lib/site-content';

export const metadata: Metadata = {
  title: 'Bảng giá',
  description: 'Giá thuê ghế và nguyên phòng tại Webie Tower theo ngày, tuần, tháng, năm. Giá chốt lúc giữ chỗ, không phí ẩn.',
  alternates: { canonical: '/pricing' },
};

const PERIODS = [
  { key: 'day', label: 'Ngày', max: `tối đa ${MAX_PERIOD_COUNT.DAY} ngày mỗi lần đặt`, fit: 'Làm vài hôm, cần chỗ yên tĩnh gặp khách' },
  { key: 'week', label: 'Tuần', max: `tối đa ${MAX_PERIOD_COUNT.WEEK} tuần`, fit: 'Dự án ngắn, nhóm đi công tác' },
  { key: 'month', label: 'Tháng', max: `tối đa ${MAX_PERIOD_COUNT.MONTH} tháng`, fit: 'Chỗ ngồi cố định, gia hạn theo tháng' },
  { key: 'year', label: 'Năm', max: `tối đa ${MAX_PERIOD_COUNT.YEAR} năm`, fit: 'Văn phòng lâu dài cho công ty nhỏ' },
] as const;

const PRICING_FAQ = [
  ...FAQ_GROUPS.find((g) => g.id === 'giu-cho')!.items.filter((i) => /Giá|Thanh toán/.test(i.q)),
  {
    q: 'Thuê 4 tuần có rẻ hơn thuê 1 tháng không?',
    a: 'Tùy bảng giá của từng phòng. Hệ thống không tự quy đổi: thuê theo tuần tính giá tuần × số tuần, thuê theo tháng tính giá tháng × số tháng. Chọn kỳ nào thì sơ đồ hiện giá của kỳ đó để bạn so sánh.',
  },
  {
    q: 'Có phí đặt cọc hay phí dịch vụ không?',
    a: 'Số tiền bạn thấy ở bước giữ chỗ là toàn bộ số tiền thanh toán trên web cho kỳ thuê đó. Hóa đơn ghi đúng số tiền này.',
  },
  ...FAQ_GROUPS.find((g) => g.id === 'huy-hoan')!.items.slice(0, 1),
];

export default function PricingPage() {
  return (
    <>
      <PageIntro
        title="Giá thuê theo kỳ, biết trước khi giữ chỗ"
        lead={
          <p>
            Mỗi ghế và mỗi phòng có giá riêng cho ngày, tuần, tháng và năm. Tiền thuê bằng đơn giá nhân số kỳ, được chốt ngay lúc giữ chỗ và ghi nguyên lên hóa
            đơn.
          </p>
        }
        actions={
          <>
            <Link href="/buildings" className={buttonClass({ size: 'lg' })}>
              Xem chỗ trống và giá
            </Link>
            <Link href="/contact" className={buttonClass({ size: 'lg', variant: 'outline' })}>
              Báo giá cho nhóm
            </Link>
          </>
        }
        aside={
          <div className="rounded-card bg-navy-50/70 p-6 sm:p-10">
            <MockPriceEditor className="mx-auto w-full max-w-sm" />
          </div>
        }
      />

      <section className={cn(CONTAINER, 'py-14 lg:py-20')}>
        <SectionHeading title="Bốn kỳ thuê, chọn theo thời gian bạn cần" text="Một booking dùng một loại kỳ. Cần lâu hơn giới hạn thì gia hạn nối tiếp, giữ đúng chỗ cũ." />
        <Suspense fallback={<PeriodCards rows={null} />}>
          <LivePeriodCards />
        </Suspense>
      </section>

      <section className={cn(CONTAINER, 'pb-14 lg:pb-20')}>
        <SectionHeading title="Mỗi loại chỗ, một cách tính giá" text="Hot desk tính theo ngày hoặc tháng, phòng họp và box họp tính theo giờ, văn phòng riêng thuê theo tháng." />
        <PhotoBand
          items={[
            { photo: PHOTOS.hotDeskRows, title: 'Hot desk', text: 'Một ghế trong khu làm việc chung, thuê theo ngày hoặc tháng.' },
            { photo: PHOTOS.meetingRoom, title: 'Phòng họp', text: 'Phòng 6–10 chỗ có màn hình, đặt theo khung giờ liền nhau.' },
            { photo: PHOTOS.meetingPod, title: 'Box họp 2 người', text: 'Gọi video hoặc phỏng vấn riêng tư ngay ở sảnh, tính theo giờ.' },
            { photo: PHOTOS.eventAudience, title: 'Hội trường 40 chỗ', text: 'Gộp ba phòng họp tầng 7 thành một sàn cho workshop, sự kiện.' },
          ]}
        />
      </section>

      <section className="border-y border-line bg-white">
        <div className={cn(CONTAINER, 'py-14 lg:py-20')}>
          <SectionHeading
            title="Giá từng phòng đang mở"
            text="Đọc trực tiếp từ hệ thống. Cột ghế là giá ghế rẻ nhất trong phòng; ghế trong cùng phòng có thể có giá khác nhau, xem đủ trên sơ đồ."
          />
          <Suspense fallback={<Skeleton className="h-72 w-full rounded-card" />}>
            <LivePriceTable />
          </Suspense>
        </div>
      </section>

      <section className={cn(CONTAINER, 'grid grid-cols-1 gap-10 py-14 lg:grid-cols-2 lg:gap-16 lg:py-20')}>
        <Reveal className="space-y-4">
          <h2 className="text-2xl font-semibold text-navy sm:text-3xl">Tính tiền thế nào</h2>
          <p className="text-muted">Không có công thức ẩn. Ví dụ với một ghế giá 1.800.000 ₫/tháng:</p>
          <ol className="space-y-3">
            {[
              ['Chọn ghế, ngày bắt đầu 15/01, thuê 3 tháng', 'Sơ đồ chỉ tô xanh những ghế trống từ 15/01 đến hết 14/04.'],
              ['Tạm tính hiện ngay', '1.800.000 ₫ × 3 tháng = 5.400.000 ₫.'],
              [`Giữ chỗ ${HOLD_MINUTES} phút`, 'Giá được chốt và ghi lên booking. Quản lý đổi giá sau đó không ảnh hưởng tới bạn.'],
              ['Thanh toán, nhận hóa đơn', 'Hóa đơn ghi 5.400.000 ₫, in hoặc lưu PDF trong tài khoản.'],
            ].map(([title, text], i) => (
              <li key={title} className="flex gap-4">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-tile bg-navy-50 text-sm font-semibold text-navy tabular-nums">{i + 1}</span>
                <div>
                  <p className="font-medium text-ink">{title}</p>
                  <p className="text-sm text-muted">{text}</p>
                </div>
              </li>
            ))}
          </ol>
        </Reveal>
        <Reveal delay={120} className="space-y-4">
          <h2 className="text-2xl font-semibold text-navy sm:text-3xl">Thuê ghế hay nguyên phòng</h2>
          <div className="overflow-hidden rounded-card bg-white shadow-card ring-1 ring-ink/[0.04]">
            <table className="w-full text-left text-sm">
              <thead className="bg-subtle text-muted">
                <tr>
                  <th className="px-4 py-3 font-medium" />
                  <th className="px-4 py-3 font-medium">Thuê ghế</th>
                  <th className="px-4 py-3 font-medium">Nguyên phòng</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {[
                  ['Hợp với', '1 người, nhóm nhỏ ngồi chung khu mở', 'Nhóm cần phòng riêng, họp kín'],
                  ['Chỗ ngồi', 'Một ghế cố định bạn chọn trên sơ đồ', 'Tất cả ghế trong phòng'],
                  ['Người khác', 'Thuê các ghế còn lại', 'Không ai đặt được ghế trong phòng'],
                  ['Điều kiện', 'Ghế đang trống trong cả kỳ', 'Phòng ghi "Thuê nguyên phòng" và chưa ai đặt ghế nào trong kỳ'],
                  ['Giá', 'Theo bảng giá của ghế', 'Theo bảng giá riêng của phòng'],
                ].map(([k, a, b]) => (
                  <tr key={k}>
                    <th scope="row" className="px-4 py-3 align-top font-medium text-ink">
                      {k}
                    </th>
                    <td className="px-4 py-3 align-top text-muted">{a}</td>
                    <td className="px-4 py-3 align-top text-muted">{b}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Reveal>
      </section>

      <section className="border-t border-line bg-white">
        <div className={cn(CONTAINER, 'grid grid-cols-1 gap-8 py-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:py-20')}>
          <div className="space-y-3">
            <h2 className="text-2xl font-semibold text-navy sm:text-3xl">Hỏi về giá</h2>
            <p className="text-muted">
              Còn thắc mắc? Xem{' '}
              <Link href="/faq" className="font-medium text-teal hover:underline">
                tất cả câu hỏi
              </Link>{' '}
              hoặc gọi hotline.
            </p>
          </div>
          <FaqList items={PRICING_FAQ} />
        </div>
      </section>

      <ClosingCta
        title="Cần giá cho cả nhóm?"
        text="Cần nhiều chỗ ngồi liền nhau hoặc thuê dài hạn cho công ty, gửi yêu cầu để Webie xếp chỗ và báo giá."
        primary={{ href: '/contact', label: 'Gửi yêu cầu' }}
        secondary={{ href: '/buildings', label: 'Tự chọn chỗ' }}
        links={[
          { href: '/how-it-works', title: 'Đặt chỗ trong vài phút', text: `Chọn ghế, giữ chỗ ${HOLD_MINUTES} phút, thanh toán và nhận hóa đơn.`, cta: 'Cách đặt chỗ' },
          { href: '/faq', title: 'Hủy và hoàn tiền', text: 'Khi nào hủy được, tiền hoàn ghi ở đâu.', cta: 'Hỏi đáp' },
        ]}
      />
    </>
  );
}

async function LivePeriodCards() {
  return <PeriodCards rows={await getPriceRows()} />;
}

function PeriodCards({ rows }: { rows: PriceRow[] | null }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {PERIODS.map((p, i) => {
        const seat = rows ? lowestOf(rows, p.key, 'seat') : null;
        const room = rows ? lowestOf(rows, p.key, 'room') : null;
        return (
          <Reveal key={p.key} delay={i * 80} className={cn('flex flex-col rounded-card border bg-white p-5', p.key === 'month' ? 'border-amber' : 'border-line')}>
            <div className="flex items-center justify-between">
              <h3 className="font-display text-xl font-semibold text-navy">Theo {p.label.toLowerCase()}</h3>
              {p.key === 'month' && <span className="rounded-md bg-amber-100 px-2 py-1 leading-none text-xs font-semibold text-amber-deep">Hay chọn nhất</span>}
            </div>
            <p className="mt-4 text-sm text-muted">Ghế từ</p>
            <p className="font-display text-2xl font-semibold text-ink tabular-nums">{seat !== null ? formatVnd(seat) : '—'}</p>
            <p className="mt-2 text-sm text-muted">Nguyên phòng từ {room !== null ? <span className="font-medium text-ink">{formatVnd(room)}</span> : '—'}</p>
            <div className="mt-4 flex-1 border-t border-line pt-4 text-sm">
              <p className="text-ink">{p.fit}</p>
              <p className="mt-1 text-muted">Thuê {p.max}</p>
            </div>
          </Reveal>
        );
      })}
    </div>
  );
}

async function LivePriceTable() {
  const rows = await getPriceRows();
  if (!rows || rows.length === 0) {
    return (
      <p className="rounded-card border border-line bg-warm-white p-6 text-muted">
        Chưa đọc được bảng giá lúc này. Giá từng ghế luôn hiện trên sơ đồ khi bạn{' '}
        <Link href="/buildings" className="font-medium text-teal hover:underline">
          chọn phòng
        </Link>
        .
      </p>
    );
  }
  const cell = (v: number | null | undefined) => (v === null || v === undefined ? <span className="text-muted">—</span> : formatVnd(v));
  return (
    <div className="overflow-x-auto rounded-card border border-line">
      <table className="w-full min-w-[60rem] text-left text-sm">
        <thead className="bg-subtle text-muted">
          <tr>
            <th className="px-4 py-3 font-medium">Phòng</th>
            <th className="px-4 py-3 font-medium">Chỗ trống</th>
            <th className="px-4 py-3 text-right font-medium">Ghế / ngày</th>
            <th className="px-4 py-3 text-right font-medium">Ghế / tháng</th>
            <th className="px-4 py-3 text-right font-medium">Ghế / năm</th>
            <th className="px-4 py-3 text-right font-medium">Nguyên phòng / ngày</th>
            <th className="px-4 py-3 text-right font-medium">Nguyên phòng / tháng</th>
            <th className="px-4 py-3 text-right font-medium">Nguyên phòng / năm</th>
            <th className="px-4 py-3" />
          </tr>
        </thead>
        <tbody className="divide-y divide-line bg-white">
          {rows.map((r) => (
            <tr key={r.roomId}>
              <td className="px-4 py-3">
                <p className="font-medium text-ink">{r.roomName}</p>
                <p className="text-xs text-muted">
                  {r.buildingName} · {r.floorName} · {r.capacity} chỗ
                </p>
              </td>
              <td className="px-4 py-3 tabular-nums">
                <span className={r.availableSeatCount > 0 ? 'font-medium text-teal' : 'text-muted'}>{r.availableSeatCount}</span>
                <span className="text-muted">/{r.seatCount} ghế</span>
              </td>
              <td className="px-4 py-3 text-right tabular-nums">{cell(r.seat.day)}</td>
              <td className="px-4 py-3 text-right tabular-nums">{cell(r.seat.month)}</td>
              <td className="px-4 py-3 text-right tabular-nums">{cell(r.seat.year)}</td>
              <td className="px-4 py-3 text-right tabular-nums">{r.room ? cell(r.room.day) : <span className="text-muted">Không áp dụng</span>}</td>
              <td className="px-4 py-3 text-right tabular-nums">{r.room ? cell(r.room.month) : <span className="text-muted">—</span>}</td>
              <td className="px-4 py-3 text-right tabular-nums">{r.room ? cell(r.room.year) : <span className="text-muted">—</span>}</td>
              <td className="px-4 py-3 text-right">
                <Link href={`/rooms/${r.roomId}`} className="font-semibold whitespace-nowrap text-teal hover:underline">
                  Xem sơ đồ
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
