import type { Metadata } from 'next';
import Link from 'next/link';
import { CoworkingTable, MeetingTable, OfficeTable, PolicyList, VirtualOfficePlans } from '@/components/public/price-tables';
import { CONTAINER, ClosingCta, FaqList, PageIntro } from '@/components/public/sections';
import { Reveal } from '@/components/reveal';
import { buttonClass } from '@/components/ui';
import { cn } from '@/lib/cn';
import { formatVnd } from '@/lib/format';
import { FROM_PRICE, VAT_NOTE } from '@/lib/price-list';
import { FAQ_GROUPS, HOLD_MINUTES } from '@/lib/site-content';

export const metadata: Metadata = {
  title: 'Bảng giá',
  description:
    'Bảng giá Webie Tower 2026: hot desk 150.000 đồng/ngày, văn phòng riêng từ 13 triệu/tháng, phòng họp từ 150.000 đồng/giờ, văn phòng ảo từ 450.000 đồng/tháng. Chưa gồm VAT.',
  alternates: { canonical: '/pricing' },
};

const GROUPS = [
  { id: 'coworking', title: 'Coworking', from: FROM_PRICE.coworking, per: '/lượt', page: '/coworking', text: 'Hot desk theo lượt, ngày, tháng và dedicated desk, tầng 2–3.' },
  { id: 'van-phong', title: 'Văn phòng', from: FROM_PRICE.office, per: '/tháng', page: '/offices', text: 'Phòng riêng 4–8 chỗ tầng 4, trọn tầng 12 chỗ tầng 5–6.' },
  { id: 'phong-hop', title: 'Phòng họp & Sự kiện', from: FROM_PRICE.meeting, per: '/giờ', page: '/meeting-events', text: 'Box họp, phòng họp 4–10 người, hội trường 40 chỗ.' },
  { id: 'van-phong-ao', title: 'Văn phòng ảo', from: FROM_PRICE.virtualOffice, per: '/tháng', page: '/virtual-office', text: 'Địa chỉ đăng ký kinh doanh, nhận thư, giờ phòng họp.' },
];

const PRICING_FAQ = [
  ...FAQ_GROUPS.find((g) => g.id === 'giu-cho')!.items.filter((i) => /Giá|Thanh toán/.test(i.q)),
  {
    q: 'Giá trên web đã gồm VAT chưa?',
    a: 'Chưa. Mọi giá trong bảng là giá chưa gồm VAT 10%.',
  },
  {
    q: 'Đặt phòng họp 4 giờ có tự giảm giá không?',
    a: 'Có. Khi đặt liền từ 4 giờ, hệ thống tính giá buổi (giảm 15%); từ 8 giờ tính giá ngày (giảm 25%). Số tiền hiện ở bước giữ chỗ đã trừ phần giảm.',
  },
  {
    q: 'Có phí đặt cọc không?',
    a: 'Thuê theo giờ và theo ngày không cọc. Văn phòng và dedicated desk cọc 1 tháng, văn phòng trọn tầng cọc 2 tháng; tiền cọc trả cùng kỳ đầu và hoàn lại khi kết thúc hợp đồng.',
  },
  ...FAQ_GROUPS.find((g) => g.id === 'huy-hoan')!.items.slice(0, 1),
];

export default function PricingPage() {
  return (
    <>
      <PageIntro
        title="Bảng giá Webie Tower 2026"
        lead={
          <p>
            Giá cho từng loại chỗ, từ một lượt hot desk tới cả tầng văn phòng. Chỗ đặt trên web được chốt giá ngay lúc giữ chỗ {HOLD_MINUTES} phút và ghi nguyên lên hóa đơn.{' '}
            {VAT_NOTE}
          </p>
        }
        actions={
          <>
            <Link href="/buildings" className={buttonClass({ size: 'lg' })}>
              Xem chỗ trống
            </Link>
            <Link href="/contact" className={buttonClass({ size: 'lg', variant: 'outline' })}>
              Báo giá cho công ty
            </Link>
          </>
        }
        aside={
          <ul className="grid gap-3 sm:grid-cols-2">
            {GROUPS.map((g) => (
              <li key={g.id}>
                <a href={`#${g.id}`} className="flex h-full flex-col rounded-card bg-white p-5 shadow-card ring-1 ring-ink/[0.04] transition-colors hover:ring-amber">
                  <span className="font-medium text-ink">{g.title}</span>
                  <span className="mt-2 text-xs text-muted">từ</span>
                  <span className="font-display text-xl font-semibold text-ink tabular-nums sm:text-2xl">{formatVnd(g.from)}</span>
                  <span className="text-sm text-muted">{g.per}</span>
                </a>
              </li>
            ))}
          </ul>
        }
      />

      {GROUPS.map((g, i) => (
        <section key={g.id} id={g.id} className={cn('scroll-mt-20', i % 2 === 1 && 'border-y border-line bg-white')}>
          <div className={cn(CONTAINER, 'py-14 lg:py-20')}>
            <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
              <Reveal className="max-w-3xl space-y-3">
                <h2 className="text-2xl font-semibold text-balance text-navy sm:text-3xl">{g.title}</h2>
                <p className="text-muted">{g.text}</p>
              </Reveal>
              <Link href={g.page} className="text-sm font-semibold text-teal hover:underline">
                Xem trang {g.title} →
              </Link>
            </div>
            {g.id === 'coworking' && <CoworkingTable />}
            {g.id === 'van-phong' && <OfficeTable />}
            {g.id === 'phong-hop' && <MeetingTable />}
            {g.id === 'van-phong-ao' && <VirtualOfficePlans />}
          </div>
        </section>
      ))}

      <section className="border-t border-line bg-white">
        <div className={cn(CONTAINER, 'grid grid-cols-1 gap-8 py-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:py-20')}>
          <Reveal className="space-y-3">
            <h2 className="text-2xl font-semibold text-navy sm:text-3xl">Chính sách đi kèm</h2>
            <p className="text-muted">Áp dụng cho mọi hợp đồng ký từ bảng giá này.</p>
          </Reveal>
          <PolicyList />
        </div>
      </section>

      <section className="border-t border-line">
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
