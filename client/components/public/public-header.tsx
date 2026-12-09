import Image from 'next/image';
import Link from 'next/link';
import { AuthNav, FooterAuthLinks } from '@/components/auth/auth-nav';
import { Logo } from '@/components/logo';
import { MobileMenu } from './mobile-menu';
import { WEBIE } from '@/lib/webie';

/** Menu trang công khai; mục có # trỏ tới các khối trên trang chủ. */
const NAV = [
  { href: '/buildings', label: 'Tòa nhà' },
  { href: '/#cach-dat', label: 'Cách đặt chỗ' },
  { href: '/#hoi-dap', label: 'Hỏi đáp' },
  { href: '/#lien-he', label: 'Liên hệ' },
];

export function PublicHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-warm-white/90 backdrop-blur">
      <div className="mx-auto flex h-20 max-w-[96rem] items-center gap-6 px-5 sm:px-8 lg:px-12">
        <Link href="/" aria-label="Trang chủ Webie Tower">
          <Logo />
        </Link>
        <nav aria-label="Menu chính" className="hidden items-center gap-1 md:flex">
          {NAV.map((item) => (
            <Link key={item.href} href={item.href} className="rounded-md px-3 py-2 text-base font-medium text-navy hover:bg-navy-50">
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <div className="hidden sm:block">
            <AuthNav />
          </div>
          <MobileMenu items={NAV} />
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
      <div className="mx-auto grid max-w-[96rem] gap-10 py-12 md:grid-cols-2 lg:grid-cols-[minmax(0,1.4fr)_repeat(3,minmax(0,1fr))] px-5 sm:px-8 lg:px-12">
        <div className="space-y-4">
          <Logo tone="light" />
          <p className="max-w-sm">Thuê ghế hoặc nguyên phòng theo ngày, tuần, tháng, năm. Chỗ được giữ trong lúc bạn thanh toán.</p>
          <a href={WEBIE.sites[0].href} className="inline-flex items-center gap-3 rounded-lg hover:text-white">
            <Image src={WEBIE.logo.id} alt="" width={40} height={30} className="h-[30px] w-10 object-contain" />
            <span>
              Một sản phẩm của <span className="font-semibold text-white">{WEBIE.company}</span>
            </span>
          </a>
        </div>

        <nav aria-label="Webie Tower">
          <h2 className={heading}>Webie Tower</h2>
          <ul className="space-y-2">
            {NAV.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className={link}>
                  {item.label}
                </Link>
              </li>
            ))}
            <li className="flex flex-col gap-2">
              <FooterAuthLinks />
            </li>
          </ul>
        </nav>

        <nav aria-label="Hệ sinh thái Webie">
          <h2 className={heading}>Hệ sinh thái Webie</h2>
          <ul className="space-y-3">
            {WEBIE.sites.map((site) => (
              <li key={site.href}>
                <a href={site.href} className="font-medium text-white/90 hover:text-white hover:underline">
                  {site.name}
                </a>
                <p className="mt-0.5 text-white/60">{site.text}</p>
              </li>
            ))}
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
        <p className="mx-auto max-w-[96rem] py-5 text-xs text-white/50 px-5 sm:px-8 lg:px-12">
          © {COPYRIGHT_YEAR} {WEBIE.company}. Bảo lưu mọi quyền.
        </p>
      </div>
    </footer>
  );
}

/** Năm cố định để footer render tĩnh được (không đọc giờ hiện tại lúc render). */
const COPYRIGHT_YEAR = 2026;
