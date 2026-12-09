import Link from 'next/link';
import { Fragment, Suspense, type CSSProperties } from 'react';
import { Photo } from '@/components/photo';
import { Reveal } from '@/components/reveal';
import { buttonClass, Skeleton } from '@/components/ui';
import { PHOTOS } from '@/lib/media';
import { WEBIE, WEBIE_MAP_EMBED, WEBIE_MAP_LINK } from '@/lib/webie';
import { FeaturedBuildings } from './featured-buildings';
import { BuildingExplorer } from './building-explorer';
import { CallBar } from './call-bar';
import { StatsTicker } from './stats-ticker';
import { SpaceFinder } from './space-finder';

/** Thời gian giữ chỗ mặc định của backend (BOOKING_HOLD_MINUTES). */
const HOLD_MINUTES = 15;

const HEADLINE = 'Chỗ làm việc còn trống, xem và giữ ngay trên sơ đồ.';

/** Đường đi của một booking, đúng thứ tự trạng thái trong hệ thống. */
const JOURNEY = [
  {
    title: 'Chọn ghế trên sơ đồ',
    text: 'Chọn ngày bắt đầu và số kỳ, giá tạm tính hiện ngay khi bạn bấm vào một ghế.',
  },
  {
    title: `Giữ chỗ ${HOLD_MINUTES} phút`,
    text: 'Ghế chuyển sang màu vàng với người khác. Mỗi tài khoản giữ tối đa 3 chỗ cùng lúc.',
  },
  {
    title: 'Thanh toán',
    text: `Trả xong, booking chuyển sang Đang thuê. Quá ${HOLD_MINUTES} phút chưa trả thì chỗ tự nhả cho người khác.`,
  },
  {
    title: 'Hóa đơn và gia hạn',
    text: 'Hóa đơn in được trong tài khoản. Gia hạn nối tiếp ngay sau ngày kết thúc, giữ đúng ghế cũ.',
  },
];

const FAQ = [
  {
    q: 'Thuê một ghế khác gì thuê nguyên phòng?',
    a: 'Thuê ghế là bạn có một chỗ cố định trong phòng, các ghế còn lại có người khác thuê. Thuê nguyên phòng là cả phòng chỉ dành cho nhóm của bạn, chỉ áp dụng với phòng có ghi "Thuê nguyên phòng".',
  },
  {
    q: 'Ngày thuê tính từ lúc nào?',
    a: 'Từ 00:00 ngày bắt đầu theo giờ Việt Nam. Thuê theo tháng hoặc năm thì tính theo lịch, ví dụ bắt đầu 15/1 thuê 1 tháng là đến hết 14/2.',
  },
  {
    q: 'Đang giữ chỗ mà đổi ý thì sao?',
    a: `Bạn tự hủy được trong mục Booking của tôi khi chưa thanh toán. Không hủy thì sau ${HOLD_MINUTES} phút chỗ cũng tự nhả.`,
  },
  {
    q: 'Đã thanh toán rồi có hủy được không?',
    a: 'Booking đã thanh toán cần quản lý tòa nhà hủy giúp. Khi đó khoản hoàn tiền được ghi lại trên booking để bạn theo dõi.',
  },
  {
    q: 'Làm sao biết chỗ còn trống hay không?',
    a: 'Sơ đồ mỗi phòng cho thấy từng ghế trống, đang có người giữ hoặc đã thuê trong đúng kỳ bạn chọn. Không cần gọi điện hỏi.',
  },
];

export default function Home() {
  return (
    <>
      <section className="border-b border-line">
        <div className="mx-auto grid max-w-[96rem] grid-cols-1 gap-10 py-10 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-16 lg:py-16 px-5 sm:px-8 lg:px-12">
          <div className="flex min-w-0 flex-col gap-6">
            <h1 className="words max-w-3xl text-4xl font-semibold leading-[1.15] text-balance text-navy sm:text-5xl xl:text-6xl">
              {HEADLINE.split(' ').map((word, i) => (
                <Fragment key={i}>
                  <span style={{ '--i': i } as CSSProperties}>{word}</span>{' '}
                </Fragment>
              ))}
            </h1>
            <p className="intro max-w-2xl text-lg text-muted sm:text-xl" style={{ '--intro-delay': '120ms' } as CSSProperties}>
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

      <section className="mx-auto w-full max-w-[96rem] py-14 lg:py-20 px-5 sm:px-8 lg:px-12">
        <Reveal className="mb-8 max-w-3xl space-y-3">
          <h2 className="text-3xl font-semibold text-balance text-navy sm:text-4xl">Nhìn vào tòa nhà, thấy ngay tầng nào còn chỗ</h2>
          <p className="text-muted">
            Mỗi ô cửa là ghế thật của tầng đó. Bấm một tầng để xem sơ đồ ghế hôm nay: ô xanh đang trống, ô vàng có người đang giữ chỗ trong {HOLD_MINUTES} phút
            thanh toán, ô xanh đậm đã có người thuê.
          </p>
        </Reveal>
        <Reveal delay={120}>
          {/* Suspense: sơ đồ đọc ngày hôm nay lúc render */}
          <Suspense fallback={<Skeleton className="h-[28rem] w-full rounded-card" />}>
            <BuildingExplorer />
          </Suspense>
        </Reveal>
      </section>

      <section className="bg-white">
        <div className="mx-auto w-full max-w-[96rem] py-14 lg:py-20 px-5 sm:px-8 lg:px-12">
          <Reveal as="h2" className="mb-8 text-3xl font-semibold text-navy sm:text-4xl">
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

      <Reveal as="section" className="mx-auto w-full max-w-[96rem] py-14 lg:py-20 px-5 sm:px-8 lg:px-12">
        <div className="mb-6 flex items-end justify-between gap-4">
          <h2 className="text-3xl font-semibold text-navy sm:text-4xl">Tòa nhà đang mở</h2>
          <Link href="/buildings" className="text-sm font-semibold text-teal hover:underline">
            Xem tất cả tòa nhà
          </Link>
        </div>
        <FeaturedBuildings />
      </Reveal>

      <section id="cach-dat" className="scroll-mt-20 border-y border-line bg-navy-50/60">
        <div className="mx-auto w-full max-w-[96rem] py-14 lg:py-20 px-5 sm:px-8 lg:px-12">
          <h2 className="mb-10 text-3xl font-semibold text-navy sm:text-4xl">Từ lúc chọn ghế đến khi có hóa đơn</h2>
          <Reveal as="ol" className="relative grid gap-8 md:grid-cols-4 md:gap-6">
            <span aria-hidden="true" className="draw-x absolute top-4 left-4 hidden h-px w-[calc(100%-2rem)] bg-navy-200 md:block" />
            <span aria-hidden="true" className="draw-y absolute top-4 bottom-4 left-4 w-px bg-navy-200 md:hidden" />
            {JOURNEY.map((step, i) => (
              <li key={step.title} className="relative flex gap-4 md:flex-col">
                <span
                  className={
                    'relative z-10 flex size-8 shrink-0 items-center justify-center rounded-full font-display text-sm font-semibold ' +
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
        className="mx-auto grid w-full max-w-[96rem] scroll-mt-20 grid-cols-1 gap-8 py-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:py-20 px-5 sm:px-8 lg:px-12"
      >
        <h2 className="text-3xl font-semibold text-navy sm:text-4xl">Câu hỏi hay gặp</h2>
        <div className="divide-y divide-line border-y border-line">
          {FAQ.map((item) => (
            <details key={item.q} className="group">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 font-medium text-ink hover:text-navy focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy [&::-webkit-details-marker]:hidden">
                {item.q}
                <span aria-hidden="true" className="text-xl leading-none text-muted transition-transform group-open:rotate-45">
                  +
                </span>
              </summary>
              <p className="max-w-2xl pb-5 text-muted">{item.a}</p>
            </details>
          ))}
        </div>
      </Reveal>

      <ContactSection />

      <section className="relative overflow-hidden bg-navy text-white">
        <div className="absolute inset-y-0 right-0 hidden w-1/2 md:block">
          <Photo photo={PHOTOS.authPanel} fill sizes="50vw" className="object-cover" alt="" />
          <div className="absolute inset-0 bg-gradient-to-r from-navy to-navy/10" />
        </div>
        <div className="relative mx-auto max-w-[96rem] py-14 lg:py-20 px-5 sm:px-8 lg:px-12">
          <div className="max-w-xl space-y-5">
            <h2 className="text-3xl font-semibold sm:text-4xl">Đã biết mình muốn ngồi đâu?</h2>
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
      <div className="mx-auto grid w-full max-w-[96rem] grid-cols-1 gap-10 py-14 lg:grid-cols-2 lg:py-20 px-5 sm:px-8 lg:px-12">
        <Reveal className="flex min-w-0 flex-col gap-6">
          <div className="space-y-3">
            <h2 className="text-3xl font-semibold text-navy sm:text-4xl">Liên hệ Webie</h2>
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
