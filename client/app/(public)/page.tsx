import Link from 'next/link';
import { buttonClass } from '@/components/ui';
import { FeaturedBuildings } from './featured-buildings';

const SPACES = [
  {
    eyebrow: 'Văn phòng · Văn phòng ảo',
    title: 'Chuyên nghiệp, đáng tin',
    text: 'Phòng riêng cho đội nhóm, thuê nguyên phòng theo tháng hoặc năm.',
    className: 'architectural-grid bg-navy text-white',
    eyebrowClass: 'text-amber',
  },
  {
    eyebrow: 'Coworking',
    title: 'Năng lượng ban ngày',
    text: 'Bàn chung đầy nắng, đặt một ghế theo ngày hoặc tuần.',
    className: 'bg-amber text-ink',
    eyebrowClass: 'text-ink/70',
  },
  {
    eyebrow: 'Rooftop bar · Sự kiện',
    title: 'Hoàng hôn & ánh vàng',
    text: 'Về đêm, tầng thượng thành điểm hẹn của cộng đồng.',
    className: 'bg-ink text-white',
    eyebrowClass: 'text-amber',
  },
];

const STEPS = [
  { title: 'Chọn tòa và phòng', text: 'Xem từng tầng, số ghế trống và bảng giá.' },
  { title: 'Chọn kỳ thuê và ghế', text: 'Ngày, tuần, tháng hoặc năm. Sơ đồ cho biết ghế nào còn trống.' },
  { title: 'Giữ chỗ và thanh toán', text: 'Chỗ được giữ trong lúc bạn thanh toán trực tuyến.' },
];

export default function Home() {
  return (
    <>
      <section className="architectural-grid bg-navy text-white">
        <div className="mx-auto flex max-w-6xl flex-col items-start gap-6 px-4 py-20 sm:px-6 lg:py-28">
          <p className="text-sm font-semibold uppercase tracking-widest text-amber">Webie Tower</p>
          <h1 className="max-w-3xl text-4xl font-semibold leading-tight sm:text-6xl">
            Ban ngày là nơi làm việc tin cậy, về đêm là điểm hẹn cộng đồng.
          </h1>
          <p className="max-w-xl text-lg text-white/75">Chọn tòa nhà, xem sơ đồ phòng và đặt chỗ ngồi của bạn theo ngày, tuần, tháng hoặc năm.</p>
          <div className="flex flex-wrap gap-3">
            <Link href="/buildings" className={buttonClass({ size: 'lg' })}>
              Xem chỗ trống
            </Link>
            <Link href="/register" className={buttonClass({ size: 'lg', variant: 'ghost', className: 'text-white hover:bg-white/10' })}>
              Tạo tài khoản
            </Link>
          </div>
        </div>
      </section>

      <section className="mx-auto grid w-full max-w-6xl gap-4 px-4 py-16 sm:px-6 md:grid-cols-3">
        {SPACES.map((space) => (
          <article key={space.title} className={`flex min-h-56 flex-col justify-end rounded-card p-6 ${space.className}`}>
            <p className={`text-xs font-semibold uppercase tracking-widest ${space.eyebrowClass}`}>{space.eyebrow}</p>
            <h2 className="mt-2 text-2xl font-semibold">{space.title}</h2>
            <p className="mt-2 text-sm opacity-80">{space.text}</p>
          </article>
        ))}
      </section>

      <section className="mx-auto w-full max-w-6xl px-4 pb-16 sm:px-6">
        <div className="mb-6 flex items-end justify-between gap-4">
          <h2 className="text-2xl font-semibold text-navy sm:text-3xl">Tòa nhà</h2>
          <Link href="/buildings" className="text-sm font-semibold text-teal hover:underline">
            Xem tất cả
          </Link>
        </div>
        <FeaturedBuildings />
      </section>

      <section className="border-t border-line bg-white">
        <div className="mx-auto grid w-full max-w-6xl gap-8 px-4 py-16 sm:px-6 md:grid-cols-3">
          {STEPS.map((step, index) => (
            <div key={step.title} className="flex gap-4">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-navy font-display text-lg font-semibold text-amber">
                {index + 1}
              </span>
              <div>
                <h3 className="text-lg font-semibold text-navy">{step.title}</h3>
                <p className="mt-1 text-sm text-muted">{step.text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
