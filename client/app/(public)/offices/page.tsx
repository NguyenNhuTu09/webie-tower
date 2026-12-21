import type { Metadata } from 'next';
import Link from 'next/link';
import { FloorLink, OfficeTable, PolicyList, TowerPhoto, contactHref } from '@/components/public/price-tables';
import { CONTAINER, ClosingCta, PageIntro, SectionHeading, StatRow } from '@/components/public/sections';
import { Reveal } from '@/components/reveal';
import { buttonClass } from '@/components/ui';
import { cn } from '@/lib/cn';
import { compactVnd } from '@/lib/tower';
import { FROM_PRICE, VAT_NOTE } from '@/lib/price-list';

export const metadata: Metadata = {
  title: 'Văn phòng riêng',
  description: 'Văn phòng riêng 4–12 chỗ tại Webie Tower, tầng 4–6. Hợp đồng 6 hoặc 12 tháng, giá từ 13 triệu đồng/tháng, cọc 1 tháng.',
  alternates: { canonical: '/offices' },
};

export default function OfficesPage() {
  return (
    <>
      <PageIntro
        title="Văn phòng riêng 4–12 chỗ, ký hợp đồng 6 hoặc 12 tháng"
        lead={
          <p>
            Ba phòng nhỏ ở tầng 4 cho nhóm 4–8 người, và hai tầng 5, 6 thuê trọn cho công ty 12 người. Dùng chung lễ tân ở sảnh, phòng họp tầng 7 và hầm xe
            máy.
          </p>
        }
        actions={
          <>
            <FloorLink floor={4} className={buttonClass({ size: 'lg' })}>
              Xem sơ đồ tầng 4
            </FloorLink>
            <Link href={contactHref('Hẹn xem phòng', 'Tôi muốn hẹn xem văn phòng.')} className={buttonClass({ size: 'lg', variant: 'outline' })}>
              Hẹn xem phòng
            </Link>
          </>
        }
        aside={<TowerPhoto file="05_van_phong_nho" caption="Văn phòng 4.01, 8 chỗ" />}
      />

      <section className={cn(CONTAINER, 'py-12 lg:py-16')}>
        <StatRow
          items={[
            { value: '5', label: 'văn phòng: 3 phòng tầng 4, 2 tầng trọn' },
            { value: '4–12', label: 'chỗ ngồi mỗi văn phòng' },
            { value: `từ ${compactVnd(FROM_PRICE.office)}`, label: 'mỗi tháng, hợp đồng 12 tháng' },
            { value: '≤ 5%', label: 'tăng giá khi gia hạn hợp đồng 12 tháng' },
          ]}
        />
      </section>

      <section className={cn(CONTAINER, 'pb-14 lg:pb-20')}>
        <SectionHeading title="Giá văn phòng" text={`Hợp đồng 12 tháng rẻ hơn khoảng 7–9% mỗi tháng so với 6 tháng. ${VAT_NOTE}`} />
        <OfficeTable />
      </section>

      <section className="border-y border-line bg-white">
        <div className={cn(CONTAINER, 'grid grid-cols-1 gap-8 py-14 lg:grid-cols-2 lg:py-20')}>
          <Reveal className="space-y-4">
            <TowerPhoto file="05_van_phong_nho" caption="Tầng 4: ba văn phòng nhỏ" />
            <h2 className="text-2xl font-semibold text-navy">Tầng 4: phòng cho nhóm nhỏ</h2>
            <p className="text-muted">
              VP 4.01 rộng 25,6 m² cho 6–8 người. VP 4.02 và 4.03 khoảng 12–13 m², bán cho 4 người để mỗi người có khoảng 3 m².
            </p>
          </Reveal>
          <Reveal delay={100} className="space-y-4">
            <TowerPhoto file="06_van_phong_tron_tang" caption="Tầng 5 và 6: văn phòng trọn tầng" />
            <h2 className="text-2xl font-semibold text-navy">Tầng 5, 6: cả tầng là của bạn</h2>
            <p className="text-muted">70 m² cho 12 chỗ, cả tầng chỉ dành cho công ty bạn. Hợp với nhóm cần chỗ ngồi cố định và góc họp nội bộ. Cọc 2 tháng.</p>
            <FloorLink floor={5} className="inline-block text-sm font-semibold text-teal hover:underline">
              Xem sơ đồ tầng 5 →
            </FloorLink>
          </Reveal>
        </div>
      </section>

      <section className={cn(CONTAINER, 'grid grid-cols-1 gap-8 py-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:py-20')}>
        <h2 className="text-2xl font-semibold text-navy sm:text-3xl">Cọc và gia hạn</h2>
        <PolicyList />
      </section>

      <ClosingCta
        title="Muốn xem phòng trước khi ký?"
        text="Hẹn giờ, lễ tân dẫn bạn đi xem các tầng văn phòng và báo phòng nào còn trống."
        primary={{ href: contactHref('Hẹn xem phòng', 'Tôi muốn hẹn xem văn phòng.'), label: 'Hẹn xem phòng' }}
        secondary={{ href: '/pricing', label: 'Xem cả bảng giá' }}
        links={[
          { href: '/coworking', title: 'Chỉ cần 1–2 chỗ?', text: 'Hot desk từ 150.000 ₫/ngày hoặc dedicated desk theo tháng.', cta: 'Coworking' },
          { href: '/meeting-events', title: 'Cần phòng họp lớn hơn?', text: 'Phòng họp 4–10 người và hội trường 40 chỗ ở tầng 7.', cta: 'Phòng họp & Sự kiện' },
        ]}
      />
    </>
  );
}
