import Link from 'next/link';
import { Logo } from '@/components/logo';

/** Hình minh họa sơ đồ ghế (không phải dữ liệu thật): T = trống, H = giữ chỗ, B = đã đặt. */
const ILLUSTRATION = ['TTBB', 'THTB', 'BTTT', 'TTHB'];
const CELL = { T: 'bg-teal-50/90', H: 'bg-amber', B: 'bg-navy-200/40' } as const;

/** Khung trang đăng nhập / đăng ký: khối navy với hình sơ đồ ghế bên trái, form bên phải. */
export default function AuthLayout({ children }: LayoutProps<'/'>) {
  return (
    <div className="grid flex-1 lg:grid-cols-[1fr_minmax(0,560px)]">
      <aside className="relative hidden flex-col justify-between bg-navy p-12 text-white lg:flex">
        <Link href="/" aria-label="Trang chủ Webie Tower">
          <Logo tone="light" />
        </Link>
        <div className="max-w-sm">
          <div aria-hidden="true" className="mb-8 grid w-56 grid-cols-4 gap-2">
            {ILLUSTRATION.join('').split('').map((c, i) => (
              <span key={i} className={`aspect-square rounded-md ${CELL[c as keyof typeof CELL]}`} />
            ))}
          </div>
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
