import type { Metadata } from 'next';
import Link from 'next/link';
import { TowerPhoto, VirtualOfficePlans, contactHref } from '@/components/public/price-tables';
import { CONTAINER, ClosingCta, PageIntro, SectionHeading } from '@/components/public/sections';
import { Reveal } from '@/components/reveal';
import { buttonClass } from '@/components/ui';
import { cn } from '@/lib/cn';
import { formatVnd } from '@/lib/format';
import { FROM_PRICE, VAT_NOTE } from '@/lib/price-list';

export const metadata: Metadata = {
  title: 'Văn phòng ảo',
  description: 'Văn phòng ảo tại Webie Tower từ 450.000 đồng/tháng: địa chỉ đăng ký kinh doanh, nhận thư, báo thư qua Zalo, giờ phòng họp và ngày hot desk.',
  alternates: { canonical: '/virtual-office' },
};

const STEPS = [
  { title: 'Chọn gói, gửi yêu cầu', text: 'Điền form liên hệ hoặc gọi hotline. Lễ tân gửi mẫu hợp đồng và danh sách giấy tờ cần cho đăng ký kinh doanh.' },
  { title: 'Ký hợp đồng, trả trước', text: 'Trả trước tối thiểu 6 tháng. Trả 12 tháng được tặng thêm 1 tháng.' },
  { title: 'Dùng địa chỉ, nhận thư', text: 'Lễ tân nhận thư và bưu phẩm 8:00–18:00. Gói Tiêu chuẩn trở lên được báo thư qua Zalo.' },
];

export default function VirtualOfficePage() {
  return (
    <>
      <PageIntro
        title={`Địa chỉ đăng ký kinh doanh từ ${formatVnd(FROM_PRICE.virtualOffice)} một tháng`}
        lead={
          <p>
            Văn phòng ảo cho công ty mới thành lập, chi nhánh hay người làm việc từ xa: dùng địa chỉ Webie Tower trên giấy phép kinh doanh, lễ tân nhận thư thay bạn, và có
            sẵn giờ phòng họp khi cần gặp khách.
          </p>
        }
        actions={
          <>
            <Link href={contactHref('Văn phòng ảo')} className={buttonClass({ size: 'lg' })}>
              Đăng ký văn phòng ảo
            </Link>
            <Link href="#goi" className={buttonClass({ size: 'lg', variant: 'outline' })}>
              So sánh 3 gói
            </Link>
          </>
        }
        aside={<TowerPhoto file="01_sanh_le_tan" caption="Sảnh và quầy lễ tân tầng 1" />}
      />

      <section className={cn(CONTAINER, 'py-14 lg:py-20')}>
        <SectionHeading id="goi" title="Ba gói văn phòng ảo" text={`Giá mỗi tháng. ${VAT_NOTE}`} />
        <VirtualOfficePlans />
      </section>

      <section className="border-y border-line bg-white">
        <div className={cn(CONTAINER, 'py-14 lg:py-20')}>
          <SectionHeading title="Đăng ký trong một buổi" />
          <ol className="grid gap-6 md:grid-cols-3">
            {STEPS.map((step, i) => (
              <Reveal as="li" key={step.title} delay={i * 80} className="flex gap-4">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-tile bg-navy-50 font-semibold text-navy tabular-nums">{i + 1}</span>
                <div>
                  <p className="font-semibold text-ink">{step.title}</p>
                  <p className="mt-1 text-sm text-muted">{step.text}</p>
                </div>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      <ClosingCta
        title="Chưa chắc chọn gói nào?"
        text="Gửi yêu cầu, lễ tân gọi lại tư vấn gói hợp với nhu cầu nhận thư và họp của công ty bạn."
        primary={{ href: contactHref('Văn phòng ảo'), label: 'Gửi yêu cầu' }}
        secondary={{ href: '/pricing', label: 'Xem cả bảng giá' }}
        links={[
          { href: '/meeting-events', title: 'Cần thêm giờ họp?', text: 'Phòng họp tầng 7 từ 150.000 ₫/giờ, đặt ngay trên web.', cta: 'Phòng họp & Sự kiện' },
          { href: '/coworking', title: 'Muốn ngồi làm vài hôm?', text: 'Hot desk 150.000 ₫/ngày, chọn ghế trên sơ đồ.', cta: 'Coworking' },
        ]}
      />
    </>
  );
}
