import Link from 'next/link';
import { AuthNav } from '@/components/auth/auth-nav';
import { buttonClass } from '@/components/ui';
import { Logo } from '@/components/logo';

/** Trang chủ tạm; landing đầy đủ làm ở bước 4. */
export default function Home() {
  return (
    <div className="architectural-grid flex flex-1 flex-col bg-navy text-white">
      <header className="flex h-16 items-center justify-between px-6">
        <Logo tone="light" />
        <AuthNav tone="light" />
      </header>
      <main className="flex flex-1 flex-col items-center justify-center gap-6 px-6 py-24 text-center">
        <h1 className="max-w-2xl text-4xl font-semibold sm:text-5xl">Ban ngày là nơi làm việc tin cậy, về đêm là điểm hẹn cộng đồng.</h1>
        <p className="max-w-md text-lg text-white/75">Chọn tòa nhà, xem sơ đồ phòng và đặt chỗ ngồi của bạn.</p>
        <Link href="/buildings" className={buttonClass({ size: 'lg' })}>
          Xem chỗ trống
        </Link>
      </main>
    </div>
  );
}
