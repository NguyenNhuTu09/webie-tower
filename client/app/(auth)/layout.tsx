import Link from 'next/link';
import { Logo } from '@/components/logo';

/** Khung trang đăng nhập / đăng ký: khối navy lưới kiến trúc bên trái, form bên phải. */
export default function AuthLayout({ children }: LayoutProps<'/'>) {
  return (
    <div className="grid flex-1 lg:grid-cols-[1fr_minmax(0,560px)]">
      <aside className="architectural-grid relative hidden flex-col justify-between bg-navy p-12 text-white lg:flex">
        <Link href="/" aria-label="Trang chủ Webie Tower">
          <Logo tone="light" />
        </Link>
        <div className="max-w-md">
          <p className="text-sm font-semibold uppercase tracking-widest text-amber">Văn phòng · Coworking · Rooftop</p>
          <h2 className="mt-3 text-4xl font-semibold leading-tight">Ban ngày là nơi làm việc tin cậy, về đêm là điểm hẹn cộng đồng.</h2>
        </div>
        <p className="text-sm text-white/60">Đặt ghế hoặc nguyên phòng theo ngày, tuần, tháng hoặc năm.</p>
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
