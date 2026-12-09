'use client';

import { cloudinaryUrl } from './media';

/**
 * Loader cho next/image (khai báo ở next.config.ts): `src` là public_id trên Cloudinary,
 * Cloudinary lo đổi cỡ và định dạng nên không cần qua Image Optimization của Next.
 */
export default function cloudinaryLoader({ src, width, quality }: { src: string; width: number; quality?: number }) {
  return cloudinaryUrl(src, { width, quality });
}
