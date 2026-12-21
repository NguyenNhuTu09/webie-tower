import type { Metadata } from 'next';
import Link from 'next/link';
import { CoworkingTable, FloorLink, TowerPhoto, contactHref } from '@/components/public/price-tables';
import { CONTAINER, ClosingCta, PageIntro, SectionHeading, StatRow } from '@/components/public/sections';
import { Reveal } from '@/components/reveal';
import { buttonClass } from '@/components/ui';
import { cn } from '@/lib/cn';
import { formatVnd } from '@/lib/format';
import { COWORKING, VAT_NOTE } from '@/lib/price-list';
import { HOLD_MINUTES } from '@/lib/site-content';

export const metadata: Metadata = {
  title: 'Coworking',
  description: 'Hot desk tại Webie Tower tầng 2–3: 150.000 đồng/ngày, 2,5 triệu đồng/tháng, gói 10 ngày và dedicated desk. Chọn ghế trên sơ đồ, giữ chỗ khi thanh toán.',
  alternates: { canonical: '/coworking' },
};

const day = COWORKING.find((r) => r.name === 'Hot desk ngày')!;
const month = COWORKING.find((r) => r.name === 'Hot desk tháng')!;

export default function CoworkingPage() {
  return (
    <>
      <PageIntro
        title={`Hot desk ${formatVnd(day.price)} một ngày, chọn đúng ghế bạn thích`}
        lead={
          <p>
            Tầng 2 và 3 là hai sàn coworking, mỗi sàn 21 chỗ: 16 bàn làm việc và 5 quầy nhìn ra cửa sổ. Chọn ghế trên sơ đồ, ghế được giữ {HOLD_MINUTES} phút trong lúc bạn
            thanh toán.
          </p>
        }
        actions={
          <>
            <FloorLink floor={2} className={buttonClass({ size: 'lg' })}>
              Chọn ghế tầng 2
            </FloorLink>
            <FloorLink floor={3} className={buttonClass({ size: 'lg', variant: 'outline' })}>
              Xem tầng 3
            </FloorLink>
          </>
        }
        aside={<TowerPhoto file="03_hot_desk_cua_so" caption="Hot desk nhìn ra cửa sổ" />}
      />

      <section className={cn(CONTAINER, 'py-12 lg:py-16')}>
        <StatRow
          items={[
            { value: '42', label: 'chỗ trên 2 tầng' },
            { value: formatVnd(day.price), label: 'một ngày' },
            { value: formatVnd(month.price), label: 'một tháng, gồm chỗ xe và locker' },
            { value: `${HOLD_MINUTES} phút`, label: 'giữ ghế trong lúc thanh toán' },
          ]}
        />
      </section>

      <section className={cn(CONTAINER, 'pb-14 lg:pb-20')}>
        <SectionHeading
          title="Giá coworking"
          text={`Hot desk ngày và tháng đặt ngay trên web. Gói nửa ngày, gói 10 ngày và dedicated desk đăng ký với lễ tân. ${VAT_NOTE}`}
        />
        <CoworkingTable />
      </section>

      <section className="border-y border-line bg-white">
        <div className={cn(CONTAINER, 'grid grid-cols-1 gap-6 py-14 md:grid-cols-2 lg:py-20')}>
          <Reveal className="rounded-card bg-warm-white p-6 ring-1 ring-ink/[0.04]">
            <h2 className="font-display text-2xl font-semibold text-navy">Hot desk</h2>
            <p className="mt-3 text-muted">
              Mỗi lần đặt, bạn chọn một ghế còn trống cho đúng những ngày mình đến. Hợp với người làm việc linh hoạt, freelancer, người cần chỗ yên tĩnh vài hôm.
            </p>
            <FloorLink floor={2} className="mt-5 inline-block text-sm font-semibold text-teal hover:underline">
              Chọn ghế →
            </FloorLink>
          </Reveal>
          <Reveal delay={100} className="rounded-card bg-warm-white p-6 ring-1 ring-ink/[0.04]">
            <h2 className="font-display text-2xl font-semibold text-navy">Dedicated desk</h2>
            <p className="mt-3 text-muted">
              Một bàn cố định chỉ của bạn, có tủ khoá riêng và 4 giờ phòng họp mỗi tháng. Hợp đồng 6 tháng {formatVnd(3_200_000)}/tháng, 12 tháng{' '}
              {formatVnd(2_900_000)}/tháng, cọc 1 tháng.
            </p>
            <Link href={contactHref('Dedicated desk', 'Tôi muốn thuê dedicated desk.')} className="mt-5 inline-block text-sm font-semibold text-teal hover:underline">
              Đăng ký dedicated desk →
            </Link>
          </Reveal>
        </div>
      </section>

      <section className={cn(CONTAINER, 'grid grid-cols-1 gap-6 py-14 md:grid-cols-2 lg:py-20')}>
        <TowerPhoto file="03_hot_desk_cua_so" caption="Quầy cửa sổ" />
        <TowerPhoto file="04_hot_desk_quay_nuoc" caption="Quầy nước và bàn đứng" />
      </section>

      <ClosingCta
        title="Ghé thử một ngày?"
        text="Chọn một ghế trống trên sơ đồ, thanh toán và đến làm việc. Không cần gọi điện hỏi còn chỗ không."
        primary={{ href: '/buildings', label: 'Xem chỗ trống' }}
        secondary={{ href: '/pricing', label: 'Xem cả bảng giá' }}
        links={[
          { href: '/meeting-events', title: 'Cần chỗ họp với khách?', text: 'Box họp 2 người ở sảnh và phòng họp tầng 7, đặt theo giờ.', cta: 'Phòng họp & Sự kiện' },
          { href: '/virtual-office', title: 'Cần địa chỉ công ty?', text: 'Văn phòng ảo từ 450.000 ₫/tháng, gói Plus có thêm 4 ngày hot desk.', cta: 'Văn phòng ảo' },
        ]}
      />
    </>
  );
}
