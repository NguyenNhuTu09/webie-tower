import Link from 'next/link';
import { Logo } from '@/components/logo';
import { NightFlag } from '@/components/public/night-flag';
import { Photo } from '@/components/photo';
import { PHOTOS } from '@/lib/media';

/** Khung trang đăng nhập / đăng ký: ảnh mặt tiền tòa nhà phủ navy bên trái, form bên phải. */
export default function AuthLayout({ children }: LayoutProps<'/'>) {
  return (
    <div className="theme-night grid flex-1 lg:grid-cols-[1fr_minmax(0,560px)]">
      <NightFlag />
      <aside className="relative isolate hidden flex-col justify-between overflow-hidden bg-navy p-12 text-white lg:flex">
        <Photo photo={PHOTOS.authPanel} alt="" fill sizes="(min-width: 1024px) 50vw, 0px" loading="eager" className="-z-20 object-cover" />
        <div aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-t from-navy via-navy/75 to-navy/35" />
        <Link href="/" aria-label="Trang chủ Webie Tower">
          <Logo tone="light" />
        </Link>
        <div className="max-w-sm">
          <h2 className="text-3xl font-semibold leading-snug">Xem ghế nào còn trống, rồi giữ đúng ghế bạn muốn.</h2>
          <p className="mt-3 text-white/70">Thuê theo ngày, tuần, tháng hoặc năm. Đăng nhập để giữ chỗ và theo dõi booking của bạn.</p>
        </div>
        <p className="text-sm text-white/75">
          <Link href="/buildings" className="underline-offset-2 hover:text-white hover:underline">
            Xem chỗ trống không cần đăng nhập →
          </Link>
        </p>
      </aside>
      <main className="flex flex-col justify-center px-6 py-12 sm:px-12">
        <Link href="/" className="mb-10 lg:hidden" aria-label="Trang chủ Webie Tower">
          <Logo />
        </Link>
        <div className="mx-auto w-full max-w-sm">{children}</div>
      </main>
    </div>
  );
}
