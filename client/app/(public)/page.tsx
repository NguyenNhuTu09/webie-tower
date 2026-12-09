import Link from 'next/link';
import { Suspense } from 'react';
import { buttonClass, Skeleton } from '@/components/ui';
import { FeaturedBuildings } from './featured-buildings';
import { HeroSeatPreview } from './hero-seat-preview';

/** Các loại chỗ trong tòa, viết thẳng điều khách thuê được gì. */
const SPACES = [
  { title: 'Phòng riêng', text: 'Thuê nguyên phòng cho đội nhóm, theo tháng hoặc năm.' },
  { title: 'Ghế coworking', text: 'Một ghế ở khu làm việc chung, thuê từ một ngày.' },
  { title: 'Rooftop', text: 'Tầng thượng mở cửa buổi tối cho sự kiện của cộng đồng.' },
];

export default function Home() {
  return (
    <>
      <section className="border-b border-line">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-[minmax(0,1fr)_28rem] lg:py-20">
          <div className="flex flex-col items-start gap-6">
            <h1 className="max-w-xl text-4xl font-semibold leading-tight text-navy sm:text-5xl">Thuê ghế làm việc theo ngày, tuần, tháng hoặc năm.</h1>
            <p className="max-w-lg text-lg text-muted">
              Xem sơ đồ từng phòng, chọn đúng ghế còn trống và giữ chỗ trong lúc thanh toán. Không cần gọi điện hỏi còn chỗ hay không.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link href="/buildings" className={buttonClass({ size: 'lg' })}>
                Xem chỗ trống
              </Link>
              <Link href="/register" className={buttonClass({ size: 'lg', variant: 'outline' })}>
                Tạo tài khoản
              </Link>
            </div>
          </div>
          <Suspense fallback={<Skeleton className="h-80 w-full rounded-card" />}>
            <HeroSeatPreview />
          </Suspense>
        </div>
      </section>

      <section className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6">
        <div className="mb-6 flex items-end justify-between gap-4">
          <h2 className="text-2xl font-semibold text-navy sm:text-3xl">Tòa nhà</h2>
          <Link href="/buildings" className="text-sm font-semibold text-teal hover:underline">
            Xem tất cả
          </Link>
        </div>
        <FeaturedBuildings />
      </section>

      <section className="mx-auto w-full max-w-6xl px-4 pb-16 sm:px-6">
        <dl className="grid divide-line border-y border-line sm:grid-cols-3 sm:divide-x">
          {SPACES.map((space) => (
            <div key={space.title} className="py-5 sm:px-6 sm:first:pl-0">
              <dt className="font-display text-lg font-semibold text-navy">{space.title}</dt>
              <dd className="mt-1 text-sm text-muted">{space.text}</dd>
            </div>
          ))}
        </dl>
      </section>
    </>
  );
}
