import Link from 'next/link';
import type { CSSProperties, ReactNode } from 'react';
import { Photo } from '@/components/photo';
import { Reveal } from '@/components/reveal';
import { buttonClass } from '@/components/ui';
import { cn } from '@/lib/cn';
import type { Photo as PhotoAsset } from '@/lib/media';
import type { FaqItem } from '@/lib/site-content';

/** Khung ngang chung của các trang công khai. */
export const CONTAINER = 'mx-auto w-full max-w-7xl px-5 sm:px-8 lg:px-12';

/** Phần mở đầu của trang con: tiêu đề, đoạn dẫn, nút và (tùy chọn) ảnh hoặc hình minh họa bên phải. */
export function PageIntro({
  title,
  lead,
  actions,
  aside,
  photo,
  children,
}: {
  title: string;
  lead: ReactNode;
  actions?: ReactNode;
  aside?: ReactNode;
  photo?: PhotoAsset;
  children?: ReactNode;
}) {
  const side = aside ?? (photo ? <PhotoPanel photo={photo} /> : null);
  return (
    <section className="theme-night dusk-glow border-b border-line bg-warm-white">
      <div className={cn(CONTAINER, 'grid grid-cols-1 gap-10 py-10 lg:py-16', !!side && 'lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-center lg:gap-16')}>
        <div className="flex min-w-0 flex-col gap-5">
          <h1 className="intro max-w-3xl text-3xl font-semibold leading-tight text-balance text-navy sm:text-4xl">{title}</h1>
          <div className="intro max-w-2xl text-lg text-muted" style={{ '--intro-delay': '120ms' } as CSSProperties}>
            {lead}
          </div>
          {actions && (
            <div className="intro flex flex-wrap gap-3" style={{ '--intro-delay': '200ms' } as CSSProperties}>
              {actions}
            </div>
          )}
          {children}
        </div>
        {side && (
          <div className="intro min-w-0" style={{ '--intro-delay': '180ms' } as CSSProperties}>
            {side}
          </div>
        )}
      </div>
    </section>
  );
}

/** Ảnh trong khung bo góc kèm ghi công tác giả. */
export function PhotoPanel({ photo, className, priority = true }: { photo: PhotoAsset; className?: string; priority?: boolean }) {
  return (
    <figure className={cn('relative aspect-[4/3] overflow-hidden rounded-card bg-navy-50', className)}>
      <Photo photo={photo} fill priority={priority} sizes="(min-width: 1024px) 40vw, 100vw" className="object-cover" />
      <figcaption className="absolute right-0 bottom-0 rounded-tl-lg bg-ink/60 px-2.5 py-1 text-[11px] text-white/80 backdrop-blur-sm">
        Ảnh: {photo.credit.name}, Unsplash
      </figcaption>
    </figure>
  );
}

export interface PhotoBandItem {
  photo: PhotoAsset;
  title: string;
  text: string;
}

/** Dải ảnh có chú thích (3–4 ảnh), dùng để minh họa không gian thật ở các trang con. */
export function PhotoBand({ items, className }: { items: PhotoBandItem[]; className?: string }) {
  return (
    <div className={cn('grid gap-5 sm:grid-cols-2', items.length >= 4 ? 'lg:grid-cols-4' : 'lg:grid-cols-3', className)}>
      {items.map((item, i) => (
        <Reveal key={item.photo.id} delay={i * 80} as="figure" className="group overflow-hidden rounded-card bg-white shadow-card ring-1 ring-ink/[0.04]">
          <div className="relative aspect-[4/3] overflow-hidden bg-navy-50">
            <Photo
              photo={item.photo}
              fill
              sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
              className="object-cover transition-transform duration-700 group-hover:scale-[1.04]"
            />
            <span className="absolute right-0 bottom-0 rounded-tl-lg bg-ink/60 px-2 py-0.5 text-[10px] text-white/75 backdrop-blur-sm">
              Ảnh: {item.photo.credit.name}, Unsplash
            </span>
          </div>
          <figcaption className="p-5">
            <p className="font-semibold text-navy">{item.title}</p>
            <p className="mt-1 text-sm text-muted">{item.text}</p>
          </figcaption>
        </Reveal>
      ))}
    </div>
  );
}

/**
 * Thẻ giới thiệu kèm hình minh họa giao diện: tiêu đề + mô tả ở trên, bên dưới là một "sân khấu"
 * lùi vào trong thẻ, hình minh họa nằm giữa và luôn hiện đủ bốn góc. Các thẻ cùng hàng cao bằng nhau.
 */
export function BentoCard({ title, text, children, className }: { title: ReactNode; text: ReactNode; children: ReactNode; className?: string }) {
  return (
    <Reveal className={cn('flex flex-col rounded-card bg-white p-2 shadow-card ring-1 ring-ink/[0.04]', className)}>
      <div className="px-4 pt-4 pb-5 sm:px-5 sm:pt-5">
        <h3 className="font-display text-xl font-semibold text-balance text-navy">{title}</h3>
        <p className="mt-2 max-w-xl text-sm text-muted">{text}</p>
      </div>
      <div className="flex flex-1 items-center justify-center rounded-[calc(var(--radius-card)-0.5rem)] bg-subtle p-5 sm:p-8">{children}</div>
    </Reveal>
  );
}

/** Tiêu đề khối: một câu nói thẳng nội dung, mô tả ngắn bên dưới. */
export function SectionHeading({ title, text, className, id }: { title: string; text?: ReactNode; className?: string; id?: string }) {
  return (
    <Reveal className={cn('mb-8 max-w-3xl space-y-3', className)}>
      <h2 id={id} className="text-2xl font-semibold text-balance text-navy sm:text-3xl">
        {title}
      </h2>
      {text && <p className="text-muted">{text}</p>}
    </Reveal>
  );
}

/** Danh sách hỏi đáp mở/đóng bằng <details>, không cần JS. */
export function FaqList({ items, className }: { items: FaqItem[]; className?: string }) {
  return (
    <div className={cn('divide-y divide-line border-y border-line', className)}>
      {items.map((item) => (
        <details key={item.q} className="group">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 font-medium text-ink hover:text-navy focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy [&::-webkit-details-marker]:hidden">
            {item.q}
            <span aria-hidden="true" className="text-xl leading-none text-muted transition-transform group-open:rotate-45">
              +
            </span>
          </summary>
          <p className="max-w-2xl pb-5 text-muted">{item.a}</p>
        </details>
      ))}
    </div>
  );
}

/**
 * Khối kết trang: lời mời hành động bên trái, hai lối đi tiếp bên phải
 * (thường là Bảng giá và Cách đặt chỗ, hoặc Liên hệ).
 */
export function ClosingCta({
  title = 'Đã biết mình muốn ngồi đâu?',
  text = 'Tạo tài khoản để giữ ghế và thanh toán. Xem chỗ trống thì không cần đăng nhập.',
  primary = { href: '/register', label: 'Tạo tài khoản' },
  secondary = { href: '/buildings', label: 'Xem chỗ trống' },
  links = [
    { href: '/pricing', title: 'Xem giá trước khi đặt', text: 'Giá từng ghế, từng phòng theo ngày, tuần, tháng, năm.', cta: 'Bảng giá' },
    { href: '/how-it-works', title: 'Đặt chỗ trong vài phút', text: 'Chọn ghế, giữ chỗ 10 phút, thanh toán và nhận hóa đơn.', cta: 'Cách đặt chỗ' },
  ],
}: {
  title?: string;
  text?: string;
  primary?: { href: string; label: string };
  secondary?: { href: string; label: string };
  links?: { href: string; title: string; text: string; cta: string }[];
}) {
  return (
    <section className="theme-night dusk-glow border-t border-line bg-warm-white">
      <div className={cn(CONTAINER, 'grid grid-cols-1 gap-10 py-14 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16 lg:py-20')}>
        <Reveal className="space-y-5">
          <h2 className="text-2xl font-semibold text-balance text-navy sm:text-3xl">{title}</h2>
          <p className="max-w-md text-muted">{text}</p>
          <div className="flex flex-wrap gap-3">
            <Link href={primary.href} className={buttonClass({ size: 'lg' })}>
              {primary.label}
            </Link>
            <Link href={secondary.href} className={buttonClass({ size: 'lg', variant: 'outline' })}>
              {secondary.label}
            </Link>
          </div>
        </Reveal>
        <div className="grid gap-4 sm:grid-cols-2">
          {links.map((link, i) => (
            <Reveal key={link.href} delay={i * 100}>
              <Link href={link.href} className="group flex h-full flex-col rounded-card bg-white shadow-card ring-1 ring-ink/[0.04] p-6 transition-colors hover:ring-navy-200">
                <span className="font-display text-lg font-semibold text-navy">{link.title}</span>
                <span className="mt-2 flex-1 text-sm text-muted">{link.text}</span>
                <span className="mt-5 text-sm font-semibold text-teal group-hover:underline">{link.cta} →</span>
              </Link>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/** Hàng số liệu: số lớn, chú thích nhỏ, có vạch ngăn. */
export function StatRow({ items }: { items: { value: string; label: string }[] }) {
  return (
    <dl className="grid grid-cols-2 gap-y-8 border-y border-line py-8 lg:grid-cols-4">
      {items.map((item, i) => (
        <Reveal key={item.label} delay={i * 80} className={cn('px-4 lg:px-6', i % 2 === 1 && 'border-l border-line', i > 0 && 'lg:border-l lg:border-line')}>
          <dt className="sr-only">{item.label}</dt>
          <dd className="font-display text-3xl font-semibold text-navy tabular-nums sm:text-4xl">{item.value}</dd>
          <dd className="mt-1 text-sm text-muted">{item.label}</dd>
        </Reveal>
      ))}
    </dl>
  );
}
