import Link from 'next/link';
import { AuthNav } from '@/components/auth/auth-nav';
import { Logo } from '@/components/logo';

export function PublicHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-warm-white/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-4 sm:px-6">
        <Link href="/" aria-label="Trang chủ Webie Tower">
          <Logo />
        </Link>
        <nav className="hidden items-center gap-1 sm:flex">
          <Link href="/buildings" className="rounded-md px-3 py-2 text-sm font-medium text-navy hover:bg-navy-50">
            Tòa nhà
          </Link>
        </nav>
        <div className="ml-auto">
          <AuthNav />
        </div>
      </div>
    </header>
  );
}

export function PublicFooter() {
  return (
    <footer className="bg-ink text-white/70">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 sm:flex-row sm:items-end sm:justify-between sm:px-6">
        <div className="space-y-2">
          <Logo tone="light" />
          <p className="max-w-sm text-sm">Văn phòng, coworking và rooftop. Đặt ghế hoặc nguyên phòng theo ngày, tuần, tháng hoặc năm.</p>
        </div>
        <nav className="flex gap-4 text-sm">
          <Link href="/buildings" className="hover:text-white">
            Tòa nhà
          </Link>
          <Link href="/login" className="hover:text-white">
            Đăng nhập
          </Link>
          <Link href="/register" className="hover:text-white">
            Đăng ký
          </Link>
        </nav>
      </div>
    </footer>
  );
}
