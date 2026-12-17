import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { CONTAINER, ClosingCta, PhotoPanel, SectionHeading } from '@/components/public/sections';
import { PHOTOS } from '@/lib/media';
import { Reveal } from '@/components/reveal';
import { cn } from '@/lib/cn';
import { HOLD_MINUTES } from '@/lib/site-content';
import { BuildingGridSkeleton } from '../featured-buildings';
import { BuildingList } from './building-list';

export const metadata: Metadata = {
  title: 'Tòa nhà',
  description: 'Các tòa nhà của Webie Tower, số ghế còn trống và giá thuê theo ngày, tuần, tháng hoặc năm.',
  alternates: { canonical: '/buildings' },
};

const TIPS = [
  { title: 'Chọn tòa, rồi chọn tầng', text: 'Trang mỗi tòa cho thấy tầng nào còn bao nhiêu ghế trống và danh sách phòng của từng tầng.' },
  { title: 'Đặt kỳ thuê trước khi chọn ghế', text: 'Sơ đồ tính chỗ trống theo cả kỳ. Ghế trống hôm nay có thể đã có người đặt từ tuần sau.' },
  { title: 'Cần cả phòng?', text: 'Phòng có ghi "Thuê nguyên phòng" cho phép đặt trọn phòng khi chưa ai đặt ghế trong kỳ đó.' },
];

export default function BuildingsPage() {
  return (
    <>
      <section className="theme-night dusk-glow border-b border-line bg-warm-white">
        <div className={cn(CONTAINER, 'grid grid-cols-1 gap-8 py-10 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-center lg:gap-16 lg:py-12')}>
          <div className="max-w-2xl space-y-4">
            <h1 className="text-3xl font-semibold text-navy sm:text-4xl">Tòa nhà</h1>
            <p className="text-lg text-muted">
              Số ghế trống trên mỗi thẻ là số thật lúc này. Chọn tòa để xem tầng, phòng và sơ đồ ghế; xem thì không cần đăng nhập.
            </p>
            <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
              <Link href="/pricing" className="font-semibold text-teal hover:underline">
                Bảng giá các phòng
              </Link>
              <Link href="/how-it-works" className="font-semibold text-teal hover:underline">
                Cách đặt chỗ
              </Link>
            </div>
          </div>
          <PhotoPanel photo={PHOTOS.saigonDusk} className="aspect-[16/9]" />
        </div>
      </section>

      <div className={cn(CONTAINER, 'pb-14')}>
        <Suspense
          fallback={
            <div className="mt-8">
              <BuildingGridSkeleton count={6} />
            </div>
          }
        >
          <BuildingList />
        </Suspense>
      </div>

      <section className="border-t border-line bg-white">
        <div className={cn(CONTAINER, 'py-14 lg:py-20')}>
          <SectionHeading title="Chọn chỗ nhanh hơn" text={`Ba điều nên biết trước khi giữ chỗ. Giữ chỗ khóa ghế cho bạn ${HOLD_MINUTES} phút để thanh toán.`} />
          <div className="grid gap-6 md:grid-cols-3">
            {TIPS.map((t, i) => (
              <Reveal key={t.title} delay={i * 80} className="border-t-2 border-amber pt-5">
                <h3 className="font-display text-lg font-semibold text-navy">{t.title}</h3>
                <p className="mt-2 text-sm text-muted">{t.text}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <ClosingCta
        title="Chưa thấy tòa phù hợp?"
        text="Cho Webie biết khu vực, số chỗ và thời gian bạn cần. Tòa mới mở sẽ hiện ở trang này."
        primary={{ href: '/contact', label: 'Gửi yêu cầu' }}
        secondary={{ href: '/faq', label: 'Hỏi đáp' }}
      />
    </>
  );
}
