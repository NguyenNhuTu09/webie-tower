import type { Metadata } from 'next';
import Link from 'next/link';
import { CONTAINER, PageIntro } from '@/components/public/sections';
import { Reveal } from '@/components/reveal';
import { Card } from '@/components/ui';
import { cn } from '@/lib/cn';
import { PHOTOS } from '@/lib/media';
import { WEBIE, WEBIE_MAP_EMBED, WEBIE_MAP_LINK } from '@/lib/webie';
import { ContactForm } from './contact-form';

export const metadata: Metadata = {
  title: 'Liên hệ',
  description: `Liên hệ ${WEBIE.company} để thuê chỗ cho nhóm, hẹn xem phòng hoặc dùng Webie Tower cho tòa nhà của bạn. Hotline ${WEBIE.hotline.display}.`,
  alternates: { canonical: '/contact' },
};

const CHANNELS = [
  { title: 'Gọi hotline', value: WEBIE.hotline.display, href: `tel:${WEBIE.hotline.tel}`, text: 'Nhanh nhất khi cần chỗ ngay hôm nay hoặc muốn hẹn xem phòng.' },
  { title: 'Gửi email', value: WEBIE.email, href: `mailto:${WEBIE.email}`, text: 'Hợp với yêu cầu báo giá cho nhóm, kèm số chỗ và thời gian.' },
  { title: 'Ghé văn phòng', value: WEBIE.address, href: WEBIE_MAP_LINK, text: 'Văn phòng Webie Vietnam ở Thủ Đức. Gọi trước để có người đón.' },
];

const REASONS = [
  { title: 'Thuê nhiều chỗ liền nhau', text: 'Cho đội từ vài người trở lên, Webie xem sơ đồ và xếp các ghế cạnh nhau trong cùng phòng.' },
  { title: 'Xem phòng trước khi đặt', text: 'Hẹn giờ ghé xem phòng, ánh sáng, chỗ để xe rồi mới giữ chỗ trên web.' },
  { title: 'Hủy booking đã thanh toán', text: 'Booking đã trả cần quản lý hủy giúp; khoản hoàn tiền được ghi trên booking.' },
  { title: 'Đưa tòa nhà của bạn lên Webie Tower', text: 'Quản lý tầng, phòng, sơ đồ ghế, giá và khách thuê trên cùng một hệ thống.', href: '/for-managers' },
];

export default function ContactPage() {
  return (
    <>
      <PageIntro
        title="Liên hệ Webie"
        lead={<p>Webie Tower do {WEBIE.company} phát triển. Gọi, gửi email hoặc điền form bên dưới, chúng tôi trả lời bằng điện thoại hoặc email bạn để lại.</p>}
        photo={PHOTOS.lounge}
      />

      <section className={cn(CONTAINER, 'py-12 lg:py-16')}>
        <div className="grid gap-4 md:grid-cols-3">
          {CHANNELS.map((c, i) => (
            <Reveal key={c.title} delay={i * 80}>
              <a
                href={c.href}
                target={c.href.startsWith('http') ? '_blank' : undefined}
                rel={c.href.startsWith('http') ? 'noreferrer' : undefined}
                className="flex h-full flex-col rounded-card bg-white shadow-card ring-1 ring-ink/[0.04] p-5 transition-colors hover:ring-navy-200"
              >
                <span className="text-sm text-muted">{c.title}</span>
                <span className="mt-1 font-display text-lg font-semibold break-words text-navy">{c.value}</span>
                <span className="mt-3 text-sm text-muted">{c.text}</span>
              </a>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="border-y border-line bg-white">
        <div className={cn(CONTAINER, 'grid grid-cols-1 gap-10 py-14 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16 lg:py-20')}>
          <Reveal className="space-y-6">
            <div className="space-y-3">
              <h2 className="text-2xl font-semibold text-navy sm:text-3xl">Gửi yêu cầu</h2>
              <p className="text-muted">Điền vài dòng về nhu cầu. Muốn tự đặt ngay thì không cần form: chọn chỗ trống ở trang Tòa nhà.</p>
            </div>
            <ul className="space-y-4">
              {REASONS.map((r) => (
                <li key={r.title} className="border-l-2 border-amber pl-4">
                  <p className="font-medium text-ink">{r.title}</p>
                  <p className="text-sm text-muted">
                    {r.text}{' '}
                    {r.href && (
                      <Link href={r.href} className="font-semibold text-teal hover:underline">
                        Xem thêm
                      </Link>
                    )}
                  </p>
                </li>
              ))}
            </ul>
          </Reveal>
          <Reveal delay={120}>
            <Card className="p-5 sm:p-8">
              <ContactForm />
            </Card>
          </Reveal>
        </div>
      </section>

      <section className={cn(CONTAINER, 'grid grid-cols-1 gap-10 py-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:py-20')}>
        <Reveal className="space-y-4">
          <h2 className="text-2xl font-semibold text-navy sm:text-3xl">Văn phòng Webie</h2>
          <p className="text-muted">{WEBIE.address}</p>
          <a href={WEBIE_MAP_LINK} target="_blank" rel="noreferrer" className="inline-block font-semibold text-teal hover:underline">
            Mở Google Maps chỉ đường
          </a>
          <div className="border-t border-line pt-5">
            <p className="mb-3 text-sm text-muted">Theo dõi Webie</p>
            <ul className="flex flex-wrap gap-2">
              {WEBIE.social.map((s) => (
                <li key={s.href}>
                  <a href={s.href} target="_blank" rel="noreferrer" className="inline-flex rounded-full border border-line bg-white px-3 py-1.5 text-sm font-medium text-navy hover:border-navy-200">
                    {s.name}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </Reveal>
        <Reveal delay={120} className="min-h-80 overflow-hidden rounded-card border border-line bg-navy-50">
          <iframe
            title={`Bản đồ văn phòng ${WEBIE.company}`}
            src={WEBIE_MAP_EMBED}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            className="block size-full min-h-96"
          />
        </Reveal>
      </section>
    </>
  );
}
