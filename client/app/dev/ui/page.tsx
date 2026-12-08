import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { UiGallery } from './ui-gallery';

export const metadata: Metadata = { title: 'Design system' };

/** Trang duyệt design system, chỉ có khi chạy dev (`npm run dev`). */
export default function DevUiPage() {
  if (process.env.NODE_ENV === 'production') notFound();
  return <UiGallery />;
}
