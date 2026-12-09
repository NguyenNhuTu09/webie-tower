import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/seo';

/** Cho bot đọc trang công khai; chặn khu cần đăng nhập. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/admin', '/my', '/account', '/invoices', '/payment', '/dev', '/login', '/register'],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
