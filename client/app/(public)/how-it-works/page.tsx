import type { Metadata } from 'next';
import Link from 'next/link';
import type { CSSProperties, ReactNode } from 'react';
import { MockHold, MockInvoice, MockRenew, MockSeatMap } from '@/components/public/mockups';
import { CONTAINER, ClosingCta, PageIntro, PhotoBand, SectionHeading } from '@/components/public/sections';
import { PHOTOS } from '@/lib/media';
import { Reveal } from '@/components/reveal';
import { buttonClass } from '@/components/ui';
import { cn } from '@/lib/cn';
import { MAX_PERIOD_COUNT } from '@/lib/period';
import { HOLD_MINUTES, MAX_HOLDS } from '@/lib/site-content';

export const metadata: Metadata = {
  title: 'Cách đặt chỗ',
  description: `Đặt ghế hoặc nguyên phòng tại Webie Tower: chọn trên sơ đồ, giữ chỗ ${HOLD_MINUTES} phút, thanh toán trực tuyến, nhận hóa đơn và gia hạn giữ đúng ghế cũ.`,
  alternates: { canonical: '/how-it-works' },
};

const STEPS: { title: string; text: string; points: string[]; mock: ReactNode }[] = [
  {
    title: 'Chọn tòa, phòng và kỳ thuê',
    text: 'Vào trang Tòa nhà, chọn tầng và phòng. Đặt ngày bắt đầu, loại kỳ (ngày, tuần, tháng, năm) và số kỳ. Sơ đồ tô màu từng ghế cho đúng khoảng thời gian đó.',
    points: ['Xanh: trống cả kỳ, bấm chọn được', 'Vàng: có người đang giữ chỗ để thanh toán', 'Xanh đậm: đã có người thuê', 'Xám: ghế đang bảo trì'],
    mock: <MockSeatMap className="mx-auto w-full max-w-sm" />,
  },
  {
    title: `Giữ chỗ trong ${HOLD_MINUTES} phút`,
    text: 'Bấm một ghế, bảng tạm tính hiện đơn giá và tổng tiền. Đăng nhập rồi bấm Giữ chỗ: ghế khóa cho riêng bạn, đồng hồ bắt đầu đếm.',
    points: [`Mỗi tài khoản giữ tối đa ${MAX_HOLDS} booking chưa thanh toán`, 'Giá được chốt ngay lúc giữ chỗ', 'Đổi ý thì hủy trong Booking của tôi, hoặc để chỗ tự nhả khi hết giờ'],
    mock: <MockHold className="mx-auto w-full max-w-xs" />,
  },
  {
    title: 'Thanh toán và nhận hóa đơn',
    text: 'Nút Thanh toán mở cổng thanh toán trực tuyến. Trả xong bạn được đưa về trang kết quả, booking chuyển sang Đang thuê và có hóa đơn ngay.',
    points: ['Hóa đơn in được, lưu PDF từ trình duyệt', 'Lịch sử thanh toán ghi từng lần trả và hoàn tiền', 'Thanh toán thất bại thì chỗ vẫn giữ tới hết giờ để bạn thử lại'],
    mock: <MockInvoice className="mx-auto w-full max-w-sm" />,
  },
  {
    title: 'Gia hạn giữ đúng chỗ cũ',
    text: 'Khi booking đang thuê, nút Gia hạn tạo kỳ mới bắt đầu ngay sau ngày kết thúc, cùng ghế hoặc cùng phòng, rồi thanh toán như lần đầu.',
    points: ['Không cần chọn lại ghế', 'Nếu đã có người đặt nối tiếp, hệ thống báo để bạn chọn chỗ khác', `Mỗi lần gia hạn tối đa ${MAX_PERIOD_COUNT.MONTH} tháng hoặc ${MAX_PERIOD_COUNT.YEAR} năm`],
    mock: <MockRenew className="mx-auto w-full max-w-sm" />,
  },
];

const STATUSES = [
  { label: 'Giữ chỗ', tone: 'bg-amber-100 text-amber-deep', text: `Đã giữ, chờ thanh toán trong ${HOLD_MINUTES} phút.` },
  { label: 'Đang thuê', tone: 'bg-navy-50 text-navy', text: 'Đã thanh toán. Chỗ là của bạn trong cả kỳ.' },
  { label: 'Hết hạn', tone: 'bg-subtle text-muted', text: 'Kỳ thuê đã qua, hoặc giữ chỗ quá giờ mà chưa trả.' },
  { label: 'Đã hủy', tone: 'bg-subtle text-muted', text: 'Bạn hủy khi đang giữ chỗ, hoặc quản lý hủy giúp booking đã trả.' },
];

export default function HowItWorksPage() {
  return (
    <>
      <PageIntro
        title="Đặt chỗ làm việc trong bốn bước, không cần gọi hỏi"
        lead={<p>Bạn thấy đúng ghế nào trống trong kỳ mình cần, giữ lại trong lúc thanh toán và có hóa đơn ngay sau đó. Mọi bước làm trên web, cả trên điện thoại.</p>}
        actions={
          <>
            <Link href="/buildings" className={buttonClass({ size: 'lg' })}>
              Bắt đầu chọn chỗ
            </Link>
            <Link href="/pricing" className={buttonClass({ size: 'lg', variant: 'outline' })}>
              Xem bảng giá
            </Link>
          </>
        }
      >
        <ol className="intro mt-2 flex flex-wrap gap-2 text-sm" style={{ '--intro-delay': '260ms' } as CSSProperties}>
          {STEPS.map((s, i) => (
            <li key={s.title}>
              <a href={`#buoc-${i + 1}`} className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-3 py-1.5 text-navy hover:border-navy-200">
                <span className="font-display font-semibold">{i + 1}</span>
                {s.title}
              </a>
            </li>
          ))}
        </ol>
      </PageIntro>

      {STEPS.map((step, i) => (
        <section key={step.title} id={`buoc-${i + 1}`} className={cn('scroll-mt-20', i % 2 === 1 && 'border-y border-line bg-white')}>
          <div className={cn(CONTAINER, 'grid grid-cols-1 items-center gap-10 py-14 lg:grid-cols-2 lg:gap-16 lg:py-20')}>
            <Reveal className={cn('space-y-4', i % 2 === 1 && 'lg:order-2')}>
              <p className="font-display text-sm font-semibold text-amber-deep">Bước {i + 1}</p>
              <h2 className="text-2xl font-semibold text-balance text-navy sm:text-3xl">{step.title}</h2>
              <p className="text-muted">{step.text}</p>
              <ul className="space-y-2 pt-2">
                {step.points.map((p) => (
                  <li key={p} className="flex gap-3 text-ink">
                    <span aria-hidden="true" className="mt-2 size-1.5 shrink-0 rotate-45 bg-amber" />
                    {p}
                  </li>
                ))}
              </ul>
            </Reveal>
            <Reveal delay={120} className={cn('rounded-card bg-navy-50/70 p-6 sm:p-10', i % 2 === 1 && 'bg-warm-white')}>
              {step.mock}
            </Reveal>
          </div>
        </section>
      ))}

      <section className={cn(CONTAINER, 'pt-14 lg:pt-20')}>
        <SectionHeading title="Ngày đầu tiên ở Webie Tower" text="Đặt xong trên web, bạn chỉ cần đến tòa nhà: lễ tân chỉ chỗ, chỗ ngồi đã sẵn, pantry ở ngay tầng." />
        <PhotoBand
          items={[
            { photo: PHOTOS.lobbyReception, title: 'Đến sảnh, báo tên ở lễ tân', text: 'Lễ tân mở 8:00–18:00, nhận thư và bưu phẩm giúp bạn.' },
            { photo: PHOTOS.windowDesk, title: 'Ngồi đúng chỗ đã chọn', text: 'Ghế bạn chọn trên sơ đồ được giữ cho bạn suốt kỳ thuê.' },
            { photo: PHOTOS.pantryCoffee, title: 'Nghỉ tay ở pantry', text: 'Quầy nước, cà phê và lò vi sóng dùng chung trên các tầng làm việc.' },
          ]}
        />
      </section>

      <section className={cn(CONTAINER, 'py-14 lg:py-20')}>
        <SectionHeading title="Trạng thái của một booking" text="Bạn thấy các nhãn này trong mục Booking của tôi. Mỗi booking chỉ đi một chiều, không quay lại trạng thái trước." />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {STATUSES.map((s, i) => (
            <Reveal key={s.label} delay={i * 80} className="rounded-card bg-white shadow-card ring-1 ring-ink/[0.04] p-5">
              <span className={cn('rounded-md px-2.5 py-1 text-sm font-semibold', s.tone)}>{s.label}</span>
              <p className="mt-4 text-sm text-muted">{s.text}</p>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="border-t border-line bg-white">
        <div className={cn(CONTAINER, 'grid grid-cols-1 gap-10 py-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:py-20')}>
          <div className="space-y-3">
            <h2 className="text-2xl font-semibold text-navy sm:text-3xl">Quy định đặt chỗ</h2>
            <p className="text-muted">Áp dụng như nhau cho mọi tòa nhà trên Webie Tower.</p>
          </div>
          <dl className="grid gap-x-10 gap-y-6 sm:grid-cols-2">
            {[
              ['Ngày tính tiền', 'Từ 00:00 ngày bắt đầu, giờ Việt Nam. Tháng và năm tính theo lịch.'],
              ['Thời gian thuê', `1 ngày đến ${MAX_PERIOD_COUNT.DAY} ngày, ${MAX_PERIOD_COUNT.WEEK} tuần, ${MAX_PERIOD_COUNT.MONTH} tháng hoặc ${MAX_PERIOD_COUNT.YEAR} năm mỗi lần đặt.`],
              ['Giữ chỗ', `${HOLD_MINUTES} phút, tối đa ${MAX_HOLDS} booking chưa trả cùng lúc.`],
              ['Hủy trước khi trả', 'Tự hủy trong tài khoản, không mất phí.'],
              ['Hủy sau khi trả', 'Liên hệ quản lý tòa nhà. Khoản hoàn tiền được ghi trên booking.'],
              ['Nguyên phòng', 'Chỉ với phòng có ghi "Thuê nguyên phòng" và chưa ai đặt ghế trong kỳ.'],
            ].map(([k, v]) => (
              <Reveal key={k}>
                <dt className="font-display font-semibold text-navy">{k}</dt>
                <dd className="mt-1 text-muted">{v}</dd>
              </Reveal>
            ))}
          </dl>
        </div>
      </section>

      <ClosingCta
        links={[
          { href: '/pricing', title: 'Xem giá trước khi đặt', text: 'Giá từng phòng theo ngày, tuần, tháng, năm.', cta: 'Bảng giá' },
          { href: '/faq', title: 'Còn thắc mắc?', text: 'Hơn 15 câu hỏi về chọn chỗ, thanh toán, hủy và hóa đơn.', cta: 'Hỏi đáp' },
        ]}
      />
    </>
  );
}
