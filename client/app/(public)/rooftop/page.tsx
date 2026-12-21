import type { Metadata } from 'next';
import Link from 'next/link';
import { FloorLink, TowerPhoto, contactHref } from '@/components/public/price-tables';
import { CONTAINER, ClosingCta, PageIntro, SectionHeading } from '@/components/public/sections';
import { Reveal } from '@/components/reveal';
import { buttonClass } from '@/components/ui';
import { cn } from '@/lib/cn';

export const metadata: Metadata = {
  title: 'Rooftop',
  description: 'Rooftop Cafe trên sân thượng Webie Tower: quầy bar dưới pergola gỗ, lounge sofa nhìn ra phố, mở cửa 7:00–23:00, tối đa 15 khách.',
  alternates: { canonical: '/rooftop' },
};

const FEATURES = [
  { title: 'Quầy bar dưới pergola gỗ', text: 'Cà phê buổi sáng, đồ uống sau giờ làm.' },
  { title: 'Hốc ngồi vòm và lounge sofa', text: 'Góc ngồi nhìn ra phố để nói chuyện riêng hay nghỉ giữa giờ.' },
  { title: 'Lan can kính cao 1,1 m', text: 'Thoáng tầm nhìn mà vẫn an toàn.' },
  { title: 'Mở cửa 7:00–23:00', text: 'Tối đa 15 khách cùng lúc.' },
];

export default function RooftopPage() {
  return (
    <>
      <PageIntro
        title="Rooftop Cafe trên sân thượng, mở từ 7:00 đến 23:00"
        lead={
          <p>Tầng trên cùng của Webie Tower là quán cafe và bar nhỏ: uống cà phê buổi sáng, tiếp khách sau buổi họp, ngắm phố lên đèn.</p>
        }
        actions={
          <>
            <Link href={contactHref('Rooftop', 'Tôi muốn hỏi lịch dùng rooftop cho buổi gặp mặt.')} className={buttonClass({ size: 'lg' })}>
              Hỏi lịch cho buổi gặp mặt
            </Link>
            <FloorLink floor={8} className={buttonClass({ size: 'lg', variant: 'outline' })}>
              Xem sơ đồ sân thượng
            </FloorLink>
          </>
        }
        aside={<TowerPhoto file="rf_01" caption="Toàn cảnh rooftop" />}
      />

      <section className={cn(CONTAINER, 'py-14 lg:py-20')}>
        <SectionHeading title="Có gì trên rooftop" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((f, i) => (
            <Reveal key={f.title} delay={i * 80} className="rounded-card bg-white p-6 shadow-card ring-1 ring-ink/[0.04]">
              <p className="font-display text-lg font-semibold text-navy">{f.title}</p>
              <p className="mt-2 text-sm text-muted">{f.text}</p>
            </Reveal>
          ))}
        </div>
      </section>

      <section className={cn(CONTAINER, 'grid grid-cols-1 gap-6 pb-14 md:grid-cols-2 lg:pb-20')}>
        <TowerPhoto file="rf_02" caption="Quầy bar dưới pergola" />
        <TowerPhoto file="rf_03" caption="Lounge sofa nhìn ra phố" />
      </section>

      <ClosingCta
        title="Tổ chức buổi gặp mặt nhỏ trên rooftop?"
        text="Rooftop nhận tối đa 15 khách. Gửi ngày giờ và số khách, lễ tân báo lịch trống và chi phí."
        primary={{ href: contactHref('Rooftop', 'Tôi muốn hỏi lịch dùng rooftop cho buổi gặp mặt.'), label: 'Gửi yêu cầu' }}
        secondary={{ href: '/meeting-events', label: 'Cần chỗ cho 40 khách' }}
        links={[
          { href: '/meeting-events', title: 'Sự kiện đông hơn', text: 'Hội trường tầng 7 cho 40 khách, có tea break.', cta: 'Phòng họp & Sự kiện' },
          { href: '/offices', title: 'Làm việc ngay bên dưới', text: 'Văn phòng riêng 4–12 chỗ ở tầng 4–6.', cta: 'Văn phòng' },
        ]}
      />
    </>
  );
}
