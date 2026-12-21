import Image from 'next/image';
import Link from 'next/link';
import { Suspense } from 'react';
import { AuthNav, FooterAuthLinks } from '@/components/auth/auth-nav';
import { Logo } from '@/components/logo';
import { MobileMenu, MobileMenuWithPath } from './mobile-menu';
import { DesktopNav, NavLinks } from './public-nav';
import { FOOTER_NAV, SITE_NAV as NAV } from '@/lib/site-content';
import { WEBIE } from '@/lib/webie';

export function PublicHeader() {
  return (
    <header className="theme-night sticky top-0 z-30 border-b border-line bg-warm-white/90 backdrop-blur hero-dark:border-white/10 hero-dark:bg-ink/85">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-6 px-5 sm:px-8 lg:px-12">
        <Link href="/" aria-label="Trang chủ Webie Tower" className="shrink-0">
          <Logo tone="light" size="lg" />
        </Link>
        <nav aria-label="Menu chính" className="hidden items-center gap-0.5 xl:flex">
          <Suspense fallback={<NavLinks items={NAV} pathname={null} />}>
            <DesktopNav items={NAV} />
          </Suspense>
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <div className="hidden sm:block">
            <AuthNav />
          </div>
          <Suspense fallback={<MobileMenu items={NAV} pathname={null} />}>
            <MobileMenuWithPath items={NAV} />
          </Suspense>
        </div>
      </div>
    </header>
  );
}

export function PublicFooter() {
  const heading = 'mb-3 font-display text-lg font-semibold text-white';
  const link = 'hover:text-white';
  return (
    <footer className="bg-ink text-white/70">
      <div className="border-b border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 py-8 px-5 sm:px-8 lg:flex-row lg:items-center lg:justify-between lg:px-12">
          <div>
            <p className="font-display text-xl font-semibold text-white">Cần chỗ cho cả nhóm hoặc muốn xem phòng trước?</p>
            <p className="mt-1">Gọi Webie, chúng tôi xếp chỗ liền nhau và hẹn giờ xem phòng cho bạn.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <a href={`tel:${WEBIE.hotline.tel}`} className="inline-flex h-11 items-center rounded-lg bg-amber px-5 font-semibold text-ink hover:bg-amber-hover">
              Gọi {WEBIE.hotline.display}
            </a>
            <Link href="/contact" className="inline-flex h-11 items-center rounded-lg border border-white/25 px-5 font-semibold text-white hover:bg-white/10">
              Gửi yêu cầu
            </Link>
          </div>
        </div>
      </div>

      <div className="mx-auto grid max-w-7xl gap-10 py-12 sm:grid-cols-2 lg:grid-cols-[minmax(0,1.5fr)_repeat(4,minmax(0,1fr))] px-5 sm:px-8 lg:px-12">
        <div className="space-y-4 sm:col-span-2 lg:col-span-1">
          <Logo tone="light" size="lg" />
          <p className="max-w-sm">Thuê ghế hoặc nguyên phòng theo ngày, tuần, tháng, năm. Chỗ được giữ trong lúc bạn thanh toán.</p>
          <a href={WEBIE.sites[0].href} className="inline-flex items-center gap-3 rounded-lg hover:text-white">
            <Image src={WEBIE.logo.id} alt="" width={40} height={30} className="h-[30px] w-10 object-contain" />
            <span>
              Một sản phẩm của <span className="font-semibold text-white">{WEBIE.company}</span>
            </span>
          </a>
        </div>

        {FOOTER_NAV.map((col, i) => (
          <nav key={col.title} aria-label={col.title}>
            <h2 className={heading}>{col.title}</h2>
            <ul className="space-y-2">
              {col.links.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className={link}>
                    {item.label}
                  </Link>
                </li>
              ))}
              {i === FOOTER_NAV.length - 1 && (
                <li className="flex flex-col gap-2">
                  <FooterAuthLinks />
                </li>
              )}
            </ul>
          </nav>
        ))}

        <nav aria-label="Hệ sinh thái Webie">
          <h2 className={heading}>Hệ sinh thái Webie</h2>
          <ul className="space-y-3">
            {WEBIE.sites.map((site) => (
              <li key={site.href}>
                <a href={site.href} className="font-medium text-white/90 hover:text-white hover:underline">
                  {site.name}
                </a>
                <p className="mt-0.5 text-sm text-white/60">{site.text}</p>
              </li>
            ))}
            <li>
              <span className="font-medium text-white">Webie Tower</span>
              <p className="mt-0.5 text-sm text-white/60">Quản lý tòa nhà và đặt chỗ làm việc theo kỳ.</p>
            </li>
          </ul>
        </nav>

        <div>
          <h2 className={heading}>Liên hệ</h2>
          <address className="space-y-2 not-italic">
            <p>{WEBIE.address}</p>
            <p>
              Hotline:{' '}
              <a href={`tel:${WEBIE.hotline.tel}`} className="font-medium text-white/90 hover:text-white">
                {WEBIE.hotline.display}
              </a>
            </p>
            <p>
              <a href={`mailto:${WEBIE.email}`} className="break-all hover:text-white">
                {WEBIE.email}
              </a>
            </p>
          </address>
          <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-2">
            {WEBIE.social.map((s) => (
              <li key={s.href}>
                <a href={s.href} target="_blank" rel="noreferrer" className={link}>
                  {s.name}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-wrap justify-between gap-3 py-5 text-xs text-white/50 px-5 sm:px-8 lg:px-12">
          <p>
            © {COPYRIGHT_YEAR} {WEBIE.company}. Bảo lưu mọi quyền.
          </p>
          <p>Giá hiển thị bằng VND, ngày giờ theo giờ Việt Nam (GMT+7).</p>
        </div>
      </div>
    </footer>
  );
}

/** Năm cố định để footer render tĩnh được (không đọc giờ hiện tại lúc render). */
const COPYRIGHT_YEAR = 2026;
