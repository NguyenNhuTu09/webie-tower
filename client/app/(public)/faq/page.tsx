import type { Metadata } from 'next';
import Link from 'next/link';
import { CONTAINER, ClosingCta, FaqList, PageIntro } from '@/components/public/sections';
import { PHOTOS } from '@/lib/media';
import { Reveal } from '@/components/reveal';
import { buttonClass } from '@/components/ui';
import { cn } from '@/lib/cn';
import { FAQ_GROUPS } from '@/lib/site-content';
import { WEBIE } from '@/lib/webie';

export const metadata: Metadata = {
  title: 'Hỏi đáp',
  description: 'Câu hỏi hay gặp khi thuê chỗ tại Webie Tower: chọn ghế, thời gian thuê, giữ chỗ, thanh toán, hủy, hoàn tiền và hóa đơn.',
  alternates: { canonical: '/faq' },
};

const COUNT = FAQ_GROUPS.reduce((sum, g) => sum + g.items.length, 0);

export default function FaqPage() {
  return (
    <>
      <PageIntro
        title="Câu hỏi hay gặp"
        lead={<p>{COUNT} câu trả lời ngắn về chọn chỗ, thời gian thuê, giữ chỗ, thanh toán, hủy và hóa đơn. Không thấy câu bạn cần thì gọi Webie.</p>}
        photo={PHOTOS.lobbyReception}
      />

      <div className={cn(CONTAINER, 'grid grid-cols-1 gap-10 py-12 lg:grid-cols-[14rem_minmax(0,1fr)] lg:gap-16 lg:py-16')}>
        <nav aria-label="Nhóm câu hỏi" className="lg:sticky lg:top-24 lg:self-start">
          <ul className="flex gap-2 overflow-x-auto pb-1 lg:flex-col lg:gap-1 [scrollbar-width:none]">
            {FAQ_GROUPS.map((g) => (
              <li key={g.id} className="shrink-0">
                <a href={`#${g.id}`} className="flex items-center justify-between gap-3 rounded-control border border-line bg-white px-3 py-2 text-sm font-medium text-navy hover:border-navy-200 lg:border-transparent lg:bg-transparent lg:hover:bg-navy-50">
                  {g.title}
                  <span className="text-xs text-muted tabular-nums">{g.items.length}</span>
                </a>
              </li>
            ))}
          </ul>
          <div className="mt-6 hidden rounded-card bg-white shadow-card ring-1 ring-ink/[0.04] p-4 lg:block">
            <p className="font-display font-semibold text-navy">Cần hỏi trực tiếp?</p>
            <a href={`tel:${WEBIE.hotline.tel}`} className="mt-1 block font-display text-lg font-semibold text-ink hover:underline">
              {WEBIE.hotline.display}
            </a>
            <Link href="/contact" className="mt-2 inline-block text-sm font-semibold text-teal hover:underline">
              Gửi yêu cầu
            </Link>
          </div>
        </nav>

        <div className="space-y-12">
          {FAQ_GROUPS.map((g) => (
            <Reveal as="section" key={g.id} id={g.id} className="scroll-mt-24">
              <h2 className="mb-2 text-2xl font-semibold text-navy">{g.title}</h2>
              <FaqList items={g.items} />
            </Reveal>
          ))}
        </div>
      </div>

      <section className="border-t border-line bg-white">
        <div className={cn(CONTAINER, 'flex flex-col gap-5 py-12 sm:flex-row sm:items-center sm:justify-between')}>
          <div>
            <h2 className="text-xl font-semibold text-navy sm:text-2xl">Vẫn chưa có câu trả lời?</h2>
            <p className="mt-1 text-muted">Gọi hotline hoặc gửi yêu cầu, Webie trả lời qua điện thoại hoặc email.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <a href={`tel:${WEBIE.hotline.tel}`} className={buttonClass({ size: 'lg' })}>
              Gọi {WEBIE.hotline.display}
            </a>
            <Link href="/contact" className={buttonClass({ size: 'lg', variant: 'outline' })}>
              Gửi yêu cầu
            </Link>
          </div>
        </div>
      </section>

      <ClosingCta />
    </>
  );
}
