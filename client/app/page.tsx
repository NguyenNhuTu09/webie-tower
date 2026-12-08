import Link from 'next/link';
import { buttonClass } from '@/components/ui';
import { Logo } from '@/components/logo';

/** Trang chủ tạm; landing đầy đủ làm ở bước 4. */
export default function Home() {
  return (
    <main className="architectural-grid flex flex-1 flex-col items-center justify-center gap-6 bg-navy px-6 py-24 text-center text-white">
      <Logo tone="light" className="text-2xl" />
      <h1 className="max-w-2xl text-4xl font-semibold sm:text-5xl">Ban ngày là nơi làm việc tin cậy, về đêm là điểm hẹn cộng đồng.</h1>
      <p className="max-w-md text-lg text-white/75">Chọn tòa nhà, xem sơ đồ phòng và đặt chỗ ngồi của bạn.</p>
      <Link href="/buildings" className={buttonClass({ size: 'lg' })}>
        Xem chỗ trống
      </Link>
    </main>
  );
}
