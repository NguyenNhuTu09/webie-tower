import Link from 'next/link';
import { Suspense } from 'react';
import { Photo } from '@/components/photo';
import { MockHold, MockInvoice, MockRenew, MockSeatMap } from '@/components/public/mockups';
import { BentoCard, FaqList } from '@/components/public/sections';
import { Reveal } from '@/components/reveal';
import { buttonClass, Skeleton } from '@/components/ui';
import { PHOTOS } from '@/lib/media';
import { HOLD_MINUTES, MAX_HOLDS, TOP_FAQ as FAQ } from '@/lib/site-content';
import { WEBIE, WEBIE_MAP_EMBED, WEBIE_MAP_LINK } from '@/lib/webie';
import { HomeHero, ZaloButton } from './home-hero';
import { FloorTour, LiveStatsBand, PhotoStrip } from './home-sections';
import { CallBar } from './call-bar';
import { SpaceFinder } from './space-finder';

export default function Home() {
  return (
    <>
      <HomeHero
        intro={
          <>
            <p className="flex items-center gap-4 text-xs font-semibold tracking-[0.25em] text-amber uppercase sm:text-sm">
              <span aria-hidden="true" className="h-px w-8 bg-amber" />
              Webie Tower · Coworking &amp; Office
            </p>
            <h1 className="mt-6 font-sans text-5xl leading-[1.05] font-normal tracking-tight text-white sm:text-6xl lg:text-7xl">
              Chọn tầng, <em className="font-display font-normal text-amber italic">chọn chỗ</em> của bạn.
            </h1>
            <p className="mt-6 max-w-md text-lg text-white/70">
              Một toà nhà cho người làm việc linh hoạt. Xoay toà nhà, rê lên từng tầng để xem chỗ trống ngay lúc này, bấm vào là đặt.
            </p>
          </>
        }
      />

      <LiveStatsBand />

      <FloorTour />

      <section className="mx-auto w-full max-w-7xl py-14 lg:py-20 px-5 sm:px-8 lg:px-12">
        <Reveal className="mb-8 max-w-3xl space-y-3">
          <h2 className="text-2xl font-semibold text-balance text-navy sm:text-3xl">Tìm chỗ theo ngày và thời gian thuê</h2>
          <p className="text-muted">
            Chọn ngày bắt đầu và thời gian thuê, Webie Tower cho bạn thấy phòng nào còn ghế trong cả kỳ đó và giá bao nhiêu. Chỗ được giữ {HOLD_MINUTES} phút
            trong lúc bạn thanh toán.
          </p>
        </Reveal>
        {/* Suspense: ô tìm đọc ngày hôm nay lúc render, Next không prerender phần này */}
        <Suspense fallback={<Skeleton className="h-96 w-full rounded-card" />}>
          <SpaceFinder />
        </Suspense>
      </section>

      <PhotoStrip />

      <section className="border-y border-line bg-navy-50/60">
        <div className="mx-auto w-full max-w-7xl py-14 lg:py-20 px-5 sm:px-8 lg:px-12">
          <Reveal className="mb-8 max-w-3xl space-y-3">
            <h2 className="text-2xl font-semibold text-balance text-navy sm:text-3xl">Một lần thuê chỗ, từ chọn ghế đến gia hạn</h2>
            <p className="text-muted">Mỗi khung dưới đây là màn hình bạn sẽ gặp, theo đúng thứ tự.</p>
          </Reveal>
          <div className="grid gap-5 lg:grid-cols-6">
            <BentoCard className="lg:col-span-3" title="Chọn đúng ghế mình muốn" text="Sơ đồ tô màu theo cả kỳ bạn chọn, bấm vào ghế là thấy giá tạm tính.">
              <MockSeatMap className="w-full max-w-xs" />
            </BentoCard>
            <BentoCard
              className="lg:col-span-3"
              title={`Giữ chỗ ${HOLD_MINUTES} phút để thanh toán`}
              text={`Ghế khóa cho riêng bạn, người khác thấy màu vàng. Tối đa ${MAX_HOLDS} chỗ cùng lúc.`}
            >
              <MockHold className="w-full max-w-[17rem]" />
            </BentoCard>
            <BentoCard className="lg:col-span-4" title="Hóa đơn có ngay sau khi trả" text="In hoặc lưu PDF trong tài khoản, mỗi lần thanh toán một hóa đơn.">
              <MockInvoice className="w-full max-w-md" />
            </BentoCard>
            <BentoCard className="lg:col-span-2" title="Gia hạn giữ ghế cũ" text="Kỳ mới nối tiếp ngay sau ngày kết thúc.">
              <MockRenew className="w-full max-w-xs" />
            </BentoCard>
          </div>
          <Link href="/how-it-works" className="mt-6 inline-block text-sm font-semibold text-teal hover:underline">
            Xem chi tiết cách đặt chỗ →
          </Link>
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
      <ZaloButton />
    </>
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
