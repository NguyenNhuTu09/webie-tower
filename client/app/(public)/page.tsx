import Link from 'next/link';
import { Fragment, Suspense, type CSSProperties, type ReactNode } from 'react';
import { Photo } from '@/components/photo';
import { MockHold, MockInvoice, MockRenew, MockSeatMap } from '@/components/public/mockups';
import { FaqList } from '@/components/public/sections';
import { Reveal } from '@/components/reveal';
import { buttonClass, Skeleton } from '@/components/ui';
import { PHOTOS, type Photo as PhotoAsset } from '@/lib/media';
import { HOLD_MINUTES, JOURNEY, MAX_HOLDS, TOP_FAQ as FAQ } from '@/lib/site-content';
import { WEBIE, WEBIE_MAP_EMBED, WEBIE_MAP_LINK } from '@/lib/webie';
import { FeaturedBuildings } from './featured-buildings';
import { HomeBuilding } from './home-building';
import { CallBar } from './call-bar';
import { StatsTicker } from './stats-ticker';
import { SpaceFinder } from './space-finder';

const HEADLINE = 'Chỗ làm việc còn trống, xem và giữ ngay trên sơ đồ.';

export default function Home() {
  return (
    <>
      <section className="border-b border-line">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 py-10 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-16 lg:py-16 px-5 sm:px-8 lg:px-12">
          <div className="flex min-w-0 flex-col gap-6">
            <h1 className="words max-w-2xl text-4xl font-semibold leading-[1.15] text-balance text-navy sm:text-5xl">
              {HEADLINE.split(' ').map((word, i) => (
                <Fragment key={i}>
                  <span style={{ '--i': i } as CSSProperties}>{word}</span>{' '}
                </Fragment>
              ))}
            </h1>
            <p className="intro max-w-2xl text-lg text-muted" style={{ '--intro-delay': '120ms' } as CSSProperties}>
              Chọn ngày bắt đầu và thời gian thuê, Webie Tower cho bạn thấy phòng nào còn ghế trong cả kỳ đó và giá bao nhiêu.
            </p>
            {/* Suspense: ô tìm đọc ngày hôm nay lúc render, Next không prerender phần này */}
            <div className="intro" style={{ '--intro-delay': '240ms' } as CSSProperties}>
              <Suspense fallback={<Skeleton className="h-96 w-full rounded-card" />}>
                <SpaceFinder />
              </Suspense>
            </div>
          </div>
          <figure className="intro relative hidden overflow-hidden rounded-card bg-navy-50 lg:block" style={{ '--intro-delay': '180ms' } as CSSProperties}>
            <Photo photo={PHOTOS.buildingCover} fill priority sizes="(min-width: 1024px) 40vw, 1px" className="object-cover" />
            <figcaption className="absolute inset-x-0 bottom-0 bg-ink/70 px-4 py-3 text-xs text-white/80 backdrop-blur-sm">
              Ảnh: {PHOTOS.buildingCover.credit.name}, Unsplash
            </figcaption>
          </figure>
        </div>
      </section>

      <StatsTicker />

      <section className="mx-auto w-full max-w-7xl py-14 lg:py-20 px-5 sm:px-8 lg:px-12">
        <Reveal className="mb-8 max-w-3xl space-y-3">
          <h2 className="text-2xl font-semibold text-balance text-navy sm:text-3xl">Nhìn vào tòa nhà, thấy ngay tầng nào còn chỗ</h2>
          <p className="text-muted">
            Bấm một tầng trên mặt tiền để mở sơ đồ tầng đó. Ghế và phòng được tô màu theo lịch thật: xanh là còn trống, vàng là có người đang giữ chỗ{' '}
            {HOLD_MINUTES} phút để thanh toán, xanh đậm là đã có người thuê. Phòng họp đặt theo giờ, chỗ ngồi và văn phòng đặt theo ngày hoặc tháng.
          </p>
        </Reveal>
        <Reveal delay={120}>
          {/* Suspense: sơ đồ đọc ngày hôm nay lúc render */}
          <Suspense fallback={<Skeleton className="h-[28rem] w-full rounded-card" />}>
            <HomeBuilding />
          </Suspense>
        </Reveal>
      </section>

      <section className="border-y border-line bg-navy-50/60">
        <div className="mx-auto w-full max-w-7xl py-14 lg:py-20 px-5 sm:px-8 lg:px-12">
          <Reveal className="mb-8 max-w-3xl space-y-3">
            <h2 className="text-2xl font-semibold text-balance text-navy sm:text-3xl">Một lần thuê chỗ, từ chọn ghế đến gia hạn</h2>
            <p className="text-muted">Mỗi khung dưới đây là màn hình bạn sẽ gặp, theo đúng thứ tự.</p>
          </Reveal>
          <div className="grid gap-5 lg:grid-cols-6">
            <HomeBento className="lg:col-span-3" title="Chọn đúng ghế mình muốn" text="Sơ đồ tô màu theo cả kỳ bạn chọn, bấm vào ghế là thấy giá tạm tính.">
              <MockSeatMap className="w-full max-w-xs rounded-b-none border-b-0" />
            </HomeBento>
            <HomeBento
              className="lg:col-span-3"
              title={`Giữ chỗ ${HOLD_MINUTES} phút để thanh toán`}
              text={`Ghế khóa cho riêng bạn, người khác thấy màu vàng. Tối đa ${MAX_HOLDS} chỗ cùng lúc.`}
            >
              <MockHold className="w-full max-w-[17rem] rounded-b-none border-b-0" />
            </HomeBento>
            <HomeBento className="lg:col-span-4" title="Hóa đơn có ngay sau khi trả" text="In hoặc lưu PDF trong tài khoản, mỗi lần thanh toán một hóa đơn.">
              <MockInvoice className="w-full max-w-sm rounded-b-none border-b-0" />
            </HomeBento>
            <HomeBento className="lg:col-span-2" title="Gia hạn giữ ghế cũ" text="Kỳ mới nối tiếp ngay sau ngày kết thúc.">
              <MockRenew className="mb-6 w-full max-w-xs" />
            </HomeBento>
          </div>
          <Link href="/how-it-works" className="mt-6 inline-block text-sm font-semibold text-teal hover:underline">
            Xem chi tiết cách đặt chỗ →
          </Link>
        </div>
      </section>

      <section className="bg-white">
        <div className="mx-auto w-full max-w-7xl py-14 lg:py-20 px-5 sm:px-8 lg:px-12">
          <Reveal as="h2" className="mb-8 text-2xl font-semibold text-navy sm:text-3xl">
            Ba kiểu chỗ trong tòa
          </Reveal>
          <div className="grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:grid-rows-2">
            <SpaceFigure
              photo={PHOTOS.coworking}
              title="Ghế ở khu làm việc chung"
              text="Thuê một ghế từ một ngày đến ba năm. Bạn chọn đúng ghế mình muốn trên sơ đồ, ghế đó giữ nguyên cho bạn suốt kỳ thuê."
              className="lg:row-span-2"
              imageClass="aspect-[4/3] lg:aspect-auto lg:h-full"
              sizes="(min-width: 1152px) 660px, 100vw"
            />
            <SpaceFigure
              photo={PHOTOS.privateRoom}
              delay={120}
              title="Phòng riêng cho cả nhóm"
              text="Thuê nguyên phòng cho cả nhóm, không ai khác đặt ghế trong phòng suốt kỳ thuê."
              imageClass="aspect-[16/9]"
              sizes="(min-width: 1152px) 440px, 100vw"
            />
            <SpaceFigure
              photo={PHOTOS.rooftop}
              delay={240}
              title="Sân thượng"
              text="Mở cửa buổi tối cho sự kiện của cộng đồng trong tòa."
              imageClass="aspect-[16/9]"
              sizes="(min-width: 1152px) 440px, 100vw"
            />
          </div>
        </div>
      </section>

      <Reveal as="section" className="mx-auto w-full max-w-7xl py-14 lg:py-20 px-5 sm:px-8 lg:px-12">
        <div className="mb-6 flex items-end justify-between gap-4">
          <h2 className="text-2xl font-semibold text-navy sm:text-3xl">Tòa nhà đang mở</h2>
          <Link href="/buildings" className="text-sm font-semibold text-teal hover:underline">
            Xem tất cả tòa nhà
          </Link>
        </div>
        <FeaturedBuildings />
      </Reveal>

      <section className="border-t border-line bg-white">
        <div className="mx-auto w-full max-w-7xl py-14 lg:py-20 px-5 sm:px-8 lg:px-12">
          <Reveal as="h2" className="mb-8 text-2xl font-semibold text-navy sm:text-3xl">
            Ai đang thuê chỗ ở Webie Tower
          </Reveal>
          <div className="grid gap-6 md:grid-cols-3">
            {AUDIENCES.map((a, i) => (
              <Reveal key={a.title} delay={i * 100}>
                <Link href={a.href} className="zoom-on-hover group flex h-full flex-col">
                  <div className="relative aspect-[4/3] overflow-hidden rounded-card bg-navy-50">
                    <Photo photo={a.photo} fill sizes="(min-width: 768px) 30vw, 100vw" className="object-cover" />
                  </div>
                  <p className="mt-4 font-display text-lg font-semibold text-navy">{a.title}</p>
                  <p className="mt-1 flex-1 text-sm text-muted">{a.text}</p>
                  <span className="mt-3 text-sm font-semibold text-teal group-hover:underline">{a.cta} →</span>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section id="cach-dat" className="scroll-mt-20 border-y border-line bg-navy-50/60">
        <div className="mx-auto w-full max-w-7xl py-14 lg:py-20 px-5 sm:px-8 lg:px-12">
          <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
            <h2 className="text-2xl font-semibold text-navy sm:text-3xl">Từ lúc chọn ghế đến khi có hóa đơn</h2>
            <Link href="/how-it-works" className="text-sm font-semibold text-teal hover:underline">
              Cách đặt chỗ chi tiết
            </Link>
          </div>
          <Reveal as="ol" className="relative grid gap-8 md:grid-cols-4 md:gap-6">
            <span aria-hidden="true" className="draw-x absolute top-4 left-4 hidden h-px w-[calc(100%-2rem)] bg-navy-200 md:block" />
            <span aria-hidden="true" className="draw-y absolute top-4 bottom-4 left-4 w-px bg-navy-200 md:hidden" />
            {JOURNEY.map((step, i) => (
              <li key={step.title} className="relative flex gap-4 md:flex-col">
                <span
                  className={
                    'relative z-10 flex size-9 shrink-0 items-center justify-center rounded-tile tabular-nums text-sm font-semibold ' +
                    (i === 1 ? 'bg-amber text-ink' : 'border border-navy-200 bg-warm-white text-navy')
                  }
                >
                  {i + 1}
                </span>
                <div>
                  <h3 className="font-display text-lg font-semibold text-navy">{step.title}</h3>
                  <p className="mt-1 text-sm text-muted">{step.text}</p>
                </div>
              </li>
            ))}
          </Reveal>
        </div>
      </section>

      <Reveal
        as="section"
        id="hoi-dap"
        className="mx-auto grid w-full max-w-7xl scroll-mt-20 grid-cols-1 gap-8 py-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:py-20 px-5 sm:px-8 lg:px-12"
      >
        <div className="space-y-3">
          <h2 className="text-2xl font-semibold text-navy sm:text-3xl">Câu hỏi hay gặp</h2>
          <Link href="/faq" className="inline-block text-sm font-semibold text-teal hover:underline">
            Xem tất cả câu hỏi
          </Link>
        </div>
        <FaqList items={FAQ} />
      </Reveal>

      <ContactSection />

      <section className="relative overflow-hidden bg-navy text-white">
        <div className="absolute inset-y-0 right-0 hidden w-1/2 md:block">
          <Photo photo={PHOTOS.authPanel} fill sizes="50vw" className="object-cover" alt="" />
          <div className="absolute inset-0 bg-gradient-to-r from-navy to-navy/10" />
        </div>
        <div className="relative mx-auto max-w-7xl py-14 lg:py-20 px-5 sm:px-8 lg:px-12">
          <div className="max-w-xl space-y-5">
            <h2 className="text-2xl font-semibold sm:text-3xl">Đã biết mình muốn ngồi đâu?</h2>
            <p className="text-white/75">Tạo tài khoản để giữ ghế và thanh toán. Xem chỗ trống thì không cần đăng nhập.</p>
            <div className="flex flex-wrap gap-3">
              <Link href="/register" className={buttonClass({ size: 'lg' })}>
                Tạo tài khoản
              </Link>
              <Link
                href="/buildings"
                className="inline-flex h-12 items-center rounded-lg border border-white/30 px-6 text-base font-semibold text-white hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                Xem chỗ trống
              </Link>
            </div>
          </div>
        </div>
      </section>

      <CallBar />
    </>
  );
}

const AUDIENCES: { title: string; text: string; href: string; cta: string; photo: PhotoAsset }[] = [
  {
    title: 'Người làm tự do',
    text: 'Thuê một ghế theo ngày hoặc theo tuần, tự chọn chỗ ngồi trên sơ đồ, không cần gọi hỏi.',
    href: '/buildings',
    cta: 'Tìm ghế trống',
    photo: PHOTOS.deskLaptop,
  },
  {
    title: 'Nhóm và công ty nhỏ',
    text: 'Thuê nguyên phòng theo tháng hoặc nhiều ghế liền nhau, một tài khoản đặt cho cả nhóm.',
    href: '/pricing',
    cta: 'Xem bảng giá',
    photo: PHOTOS.teamMeeting,
  },
  {
    title: 'Chủ và quản lý tòa nhà',
    text: 'Khai báo tầng, phòng, sơ đồ ghế và giá; theo dõi khách thuê, doanh thu, hoàn tiền.',
    href: '/for-managers',
    cta: 'Cho quản lý tòa nhà',
    photo: PHOTOS.lounge,
  },
];

function HomeBento({ title, text, children, className }: { title: string; text: string; children: ReactNode; className?: string }) {
  return (
    <Reveal className={'flex flex-col overflow-hidden rounded-card bg-white shadow-card ring-1 ring-ink/[0.04] ' + (className ?? '')}>
      <div className="p-6 pb-0">
        <h3 className="font-display text-xl font-semibold text-navy">{title}</h3>
        <p className="mt-2 max-w-md text-sm text-muted">{text}</p>
      </div>
      <div className="mt-6 flex flex-1 items-end justify-center bg-warm-white px-6 pt-6">{children}</div>
    </Reveal>
  );
}

function SpaceFigure({
  photo,
  title,
  text,
  className,
  imageClass,
  sizes,
  delay = 0,
}: {
  photo: (typeof PHOTOS)[keyof typeof PHOTOS];
  title: string;
  text: string;
  className?: string;
  imageClass: string;
  sizes: string;
  delay?: number;
}) {
  return (
    <Reveal as="figure" delay={delay} className={'zoom-on-hover flex flex-col gap-3 ' + (className ?? '')}>
      <div className={'relative min-h-0 flex-1 overflow-hidden rounded-card bg-navy-50 ' + imageClass}>
        <Photo photo={photo} fill sizes={sizes} className="object-cover" />
      </div>
      <figcaption>
        <p className="font-display text-lg font-semibold text-navy">{title}</p>
        <p className="mt-1 max-w-md text-sm text-muted">{text}</p>
      </figcaption>
    </Reveal>
  );
}

/** Liên hệ văn phòng Webie Vietnam, kèm bản đồ, giống khối liên hệ của các site Webie khác. */
function ContactSection() {
  return (
    <section id="lien-he" className="scroll-mt-20 border-t border-line bg-white">
      <div className="mx-auto grid w-full max-w-7xl grid-cols-1 gap-10 py-14 lg:grid-cols-2 lg:py-20 px-5 sm:px-8 lg:px-12">
        <Reveal className="flex min-w-0 flex-col gap-6">
          <div className="space-y-3">
            <h2 className="text-2xl font-semibold text-navy sm:text-3xl">Liên hệ Webie</h2>
            <p className="max-w-md text-muted">
              Webie Tower do {WEBIE.company} phát triển. Cần thuê nhiều chỗ cho cả công ty hoặc muốn xem phòng trước khi đặt, hãy gọi hoặc ghé văn phòng.
            </p>
          </div>
          <dl className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <dt className="text-sm text-muted">Văn phòng</dt>
              <dd className="font-medium text-ink">{WEBIE.address}</dd>
            </div>
            <div>
              <dt className="text-sm text-muted">Hotline</dt>
              <dd>
                <a href={`tel:${WEBIE.hotline.tel}`} className="font-display text-xl font-semibold text-navy hover:underline">
                  {WEBIE.hotline.display}
                </a>
              </dd>
            </div>
            <div className="min-w-0">
              <dt className="text-sm text-muted">Email</dt>
              <dd>
                <a href={`mailto:${WEBIE.email}`} className="font-medium break-all text-navy hover:underline">
                  {WEBIE.email}
                </a>
              </dd>
            </div>
          </dl>
          <div className="flex flex-wrap gap-3">
            <a href={`tel:${WEBIE.hotline.tel}`} className={buttonClass({ size: 'lg' })}>
              Gọi {WEBIE.hotline.display}
            </a>
            <a href={WEBIE_MAP_LINK} target="_blank" rel="noreferrer" className={buttonClass({ size: 'lg', variant: 'outline' })}>
              Chỉ đường
            </a>
          </div>
          <div className="border-t border-line pt-6">
            <p className="mb-3 text-sm text-muted">Các sản phẩm khác của Webie</p>
            <ul className="grid gap-3 sm:grid-cols-2">
              {WEBIE.sites.map((site) => (
                <li key={site.href}>
                  <a href={site.href} className="block h-full rounded-card border border-line p-4 transition-colors hover:border-navy-200 hover:bg-navy-50">
                    <span className="font-display font-semibold text-navy">{site.name}</span>
                    <span className="mt-1 block text-sm text-muted">{site.text}</span>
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
            className="block size-full min-h-80"
          />
        </Reveal>
      </div>
    </section>
  );
}
