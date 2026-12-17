/* eslint-disable @next/next/no-img-element -- ảnh phối cảnh có thể là file tĩnh /webie-tower/photos/..., không đi qua loader Cloudinary của next/image */
'use client';

import { useEffect, useRef, useState } from 'react';
import type { FloorPhoto } from '@/lib/api';
import { cn } from '@/lib/cn';
import { planImageUrl } from '@/lib/plan';

/** Lưới ảnh phối cảnh của một tầng, bấm để xem phóng to (←/→ chuyển ảnh, Esc hoặc bấm nền để đóng). */
export function PhotoGallery({ photos, title, className }: { photos: FloorPhoto[]; title: string; className?: string }) {
  const [index, setIndex] = useState<number | null>(null);
  const ref = useRef<HTMLDialogElement>(null);
  const open = index !== null;

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  if (photos.length === 0) return null;
  const count = photos.length;
  const step = (delta: number) => setIndex((i) => (i === null ? i : (i + delta + count) % count));
  const current = index === null ? null : photos[index];

  return (
    <section className={className} aria-label={title}>
      <h2 className="mb-3 text-lg font-semibold text-navy">{title}</h2>
      <ul className="grid grid-cols-2 gap-3">
        {photos.map((photo, i) => (
          <li key={photo.image} className={cn(count % 2 === 1 && i === 0 && 'col-span-2')}>
            <button
              type="button"
              onClick={() => setIndex(i)}
              className="group relative block w-full overflow-hidden rounded-control bg-subtle shadow-card ring-1 ring-ink/[0.04] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber"
              aria-label={`Xem lớn: ${photo.caption ?? `ảnh ${i + 1}`}`}
            >
              <img
                src={planImageUrl(photo.image, 1200)}
                alt={photo.caption ?? ''}
                loading="lazy"
                className={cn('block w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]', count % 2 === 1 && i === 0 ? 'aspect-[16/7]' : 'aspect-[4/3]')}
              />
              {photo.caption && (
                <span className="absolute bottom-2 left-2 max-w-[calc(100%-1rem)] truncate rounded-md bg-ink/70 px-2 py-1 text-xs text-white backdrop-blur-sm">{photo.caption}</span>
              )}
            </button>
          </li>
        ))}
      </ul>

      <dialog
        ref={ref}
        onClose={() => setIndex(null)}
        onClick={(event) => {
          if (event.target === ref.current) setIndex(null);
        }}
        onKeyDown={(event) => {
          if (event.key === 'ArrowRight') step(1);
          if (event.key === 'ArrowLeft') step(-1);
        }}
        className="m-auto max-h-[calc(100vh-2rem)] w-[calc(100%-2rem)] max-w-6xl overflow-hidden rounded-card bg-ink p-0 text-white shadow-xl backdrop:bg-ink/80"
        aria-label={title}
      >
        {current && (
          <figure>
            <img src={planImageUrl(current.image, 1600)} alt={current.caption ?? ''} className="block max-h-[calc(100vh-7rem)] w-full object-contain" />
            <figcaption className="flex items-center gap-3 px-4 py-3 text-sm">
              <span className="min-w-0 flex-1 truncate">{current.caption}</span>
              <span className="tabular-nums text-white/70">
                {index! + 1}/{count}
              </span>
              {count > 1 && (
                <>
                  <LightboxButton label="Ảnh trước" onClick={() => step(-1)}>
                    ‹
                  </LightboxButton>
                  <LightboxButton label="Ảnh sau" onClick={() => step(1)}>
                    ›
                  </LightboxButton>
                </>
              )}
              <LightboxButton label="Đóng" onClick={() => setIndex(null)}>
                ×
              </LightboxButton>
            </figcaption>
          </figure>
        )}
      </dialog>
    </section>
  );
}

function LightboxButton({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className="grid size-9 place-items-center rounded-control bg-white/10 text-xl leading-none hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-amber"
    >
      {children}
    </button>
  );
}
