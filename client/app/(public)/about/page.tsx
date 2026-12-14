import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { Photo } from '@/components/photo';
import { CONTAINER, ClosingCta, PageIntro, SectionHeading, StatRow } from '@/components/public/sections';
import { Reveal } from '@/components/reveal';
import { buttonClass } from '@/components/ui';
import { cn } from '@/lib/cn';
import { PHOTOS } from '@/lib/media';
import { MAX_PERIOD_COUNT } from '@/lib/period';
import { HOLD_MINUTES } from '@/lib/site-content';
import { WEBIE } from '@/lib/webie';

export const metadata: Metadata = {
  title: 'Giới thiệu',
  description: `Webie Tower là hệ thống quản lý tòa nhà và đặt chỗ làm việc của ${WEBIE.company}, sản phẩm thứ ba trong hệ sinh thái Webie.`,
  alternates: { canonical: '/about' },
};

const PRINCIPLES = [
  {
    title: 'Thấy chỗ trống thật, không phải "liên hệ để biết"',
    text: 'Sơ đồ ghế tính theo đúng kỳ bạn chọn. Ghế xanh là trống cả kỳ, không cần nhắn tin hỏi lại.',
  },
  {
    title: 'Giá ghi rõ, chốt lúc giữ chỗ',
    text: 'Mỗi ghế, mỗi phòng có giá theo ngày, tuần, tháng, năm. Số tiền trên hóa đơn đúng bằng số tiền bạn thấy lúc giữ chỗ.',
  },
  {
    title: 'Không ai bị đặt trùng',
    text: `Ghế đang có người thanh toán được khóa ${HOLD_MINUTES} phút. Hai người không thể trả tiền cho cùng một chỗ trong cùng thời gian.`,
  },
  {
    title: 'Chủ tòa và khách dùng chung một nguồn dữ liệu',
    text: 'Quản lý sửa sơ đồ hay giá, khách thấy ngay. Khách thanh toán, quản lý thấy ngay trong danh sách khách thuê.',
  },
];

export default function AboutPage() {
  return (
    <>
      <PageIntro
        title="Webie Tower: đặt chỗ làm việc như đặt vé, quản lý tòa nhà trên một màn hình"
        lead={
          <p>
            {WEBIE.company} làm website và phần mềm cho doanh nghiệp ở TP. Hồ Chí Minh. Webie Tower ra đời từ một việc rất cụ thể: người đi thuê chỗ phải gọi điện hỏi
            còn ghế không, còn người cho thuê phải dò bảng tính để trả lời.
          </p>
        }
        photo={PHOTOS.saigon}
      />

      <section className={cn(CONTAINER, 'py-12 lg:py-16')}>
        <StatRow
          items={[
            { value: '4', label: 'kỳ thuê: ngày, tuần, tháng, năm' },
            { value: `${HOLD_MINUTES} phút`, label: 'giữ chỗ trong lúc thanh toán' },
            { value: `${MAX_PERIOD_COUNT.YEAR} năm`, label: 'thời gian thuê tối đa mỗi lần đặt' },
            { value: '3', label: 'vai trò: quản trị, quản lý tòa, khách thuê' },
          ]}
        />
      </section>

      <section className={cn(CONTAINER, 'pb-14 lg:pb-20')}>
        <SectionHeading title="Bốn điều Webie Tower giữ đúng" />
        <div className="grid gap-x-10 gap-y-8 md:grid-cols-2">
          {PRINCIPLES.map((p, i) => (
            <Reveal key={p.title} delay={(i % 2) * 100} className="border-t-2 border-navy pt-5">
              <h3 className="font-display text-xl font-semibold text-navy">{p.title}</h3>
              <p className="mt-2 text-muted">{p.text}</p>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="border-y border-line bg-white">
        <div className={cn(CONTAINER, 'grid grid-cols-1 gap-10 py-14 lg:grid-cols-2 lg:items-center lg:gap-16 lg:py-20')}>
          <Reveal className="space-y-5">
            <h2 className="text-2xl font-semibold text-balance text-navy sm:text-3xl">Dành cho người ngồi làm việc và người vận hành tòa</h2>
            <p className="text-muted">
              Người làm tự do thuê một ghế vài ngày. Nhóm khởi nghiệp thuê nguyên phòng theo tháng. Công ty nhỏ thuê chỗ cố định cả năm. Cả ba đặt theo cùng một
              cách, trên cùng một sơ đồ.
            </p>
            <p className="text-muted">Phía sau, quản lý tòa nhà khai báo tầng, phòng, ghế và giá, theo dõi khách thuê, doanh thu và hoàn tiền trong khu quản lý.</p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link href="/buildings" className={buttonClass({ size: 'lg' })}>
                Tìm chỗ ngồi
              </Link>
              <Link href="/for-managers" className={buttonClass({ size: 'lg', variant: 'outline' })}>
                Cho quản lý tòa nhà
              </Link>
            </div>
          </Reveal>
          <Reveal delay={120} className="grid grid-cols-2 gap-4">
            <div className="relative col-span-2 aspect-[16/9] overflow-hidden rounded-card bg-navy-50">
              <Photo photo={PHOTOS.deskLaptop} fill sizes="(min-width: 1024px) 40vw, 100vw" className="object-cover" />
            </div>
            <div className="relative aspect-[4/3] overflow-hidden rounded-card bg-navy-50">
              <Photo photo={PHOTOS.coworking} fill sizes="(min-width: 1024px) 20vw, 50vw" className="object-cover" />
            </div>
            <div className="relative aspect-[4/3] overflow-hidden rounded-card bg-navy-50">
              <Photo photo={PHOTOS.privateRoom} fill sizes="(min-width: 1024px) 20vw, 50vw" className="object-cover" />
            </div>
            <p className="col-span-2 text-xs text-muted">
              Ảnh: {PHOTOS.deskLaptop.credit.name}, {PHOTOS.coworking.credit.name}, {PHOTOS.privateRoom.credit.name} (Unsplash)
            </p>
          </Reveal>
        </div>
      </section>

      <section className={cn(CONTAINER, 'py-14 lg:py-20')}>
        <SectionHeading
          title="Sản phẩm thứ ba trong hệ sinh thái Webie"
          text="Cùng đội ngũ, cùng cách làm: website cho doanh nghiệp, hệ thống quản lý sự kiện, và giờ là quản lý tòa nhà."
        />
        <div className="grid gap-4 md:grid-cols-3">
          {WEBIE.sites.map((site, i) => (
            <Reveal key={site.href} delay={i * 80}>
              <a href={site.href} className="flex h-full flex-col rounded-card bg-ink p-6 text-white/75 transition-colors hover:bg-navy-900">
                <Image src={WEBIE.logo.id} alt="" width={40} height={30} className="h-[30px] w-10 object-contain" />
                <span className="mt-5 font-display text-xl font-semibold text-white">{site.name}</span>
                <span className="mt-2 flex-1 text-sm">{site.text}</span>
                <span className="mt-5 text-sm font-semibold text-amber">{site.href.replace(/^https:\/\/|\/$/g, '')} →</span>
              </a>
            </Reveal>
          ))}
          <Reveal delay={160}>
            <div className="flex h-full flex-col rounded-card border-2 border-amber bg-white p-6">
              <span className="text-sm font-semibold text-amber-deep">Bạn đang ở đây</span>
              <span className="mt-5 font-display text-xl font-semibold text-navy">Webie Tower</span>
              <span className="mt-2 flex-1 text-sm text-muted">Quản lý tòa nhà, phòng, sơ đồ ghế và đặt chỗ làm việc theo ngày, tuần, tháng, năm.</span>
            </div>
          </Reveal>
        </div>
      </section>

      <section className="relative overflow-hidden bg-navy text-white">
        <div className="absolute inset-0">
          <Photo photo={PHOTOS.rooftop} fill sizes="100vw" className="object-cover opacity-30" alt="" />
        </div>
        <div className={cn(CONTAINER, 'relative py-14 lg:py-20')}>
          <Reveal className="max-w-2xl space-y-4">
            <h2 className="text-2xl font-semibold sm:text-3xl">Văn phòng Webie Vietnam</h2>
            <p className="text-white/80">{WEBIE.address}</p>
            <p className="text-white/80">
              Hotline{' '}
              <a href={`tel:${WEBIE.hotline.tel}`} className="font-semibold text-white hover:underline">
                {WEBIE.hotline.display}
              </a>
            </p>
            <Link href="/contact" className="inline-flex h-12 items-center rounded-lg bg-amber px-6 font-semibold text-ink hover:bg-amber-hover">
              Liên hệ
            </Link>
          </Reveal>
        </div>
      </section>

      <ClosingCta />
    </>
  );
}
