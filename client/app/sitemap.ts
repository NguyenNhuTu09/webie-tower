import type { MetadataRoute } from 'next';
import { listPublicBuildings, SITE_URL } from '@/lib/seo';

/** Trang chủ, các trang giới thiệu, danh sách tòa và từng tòa đang hoạt động (đọc từ backend, cache vài phút). */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const buildings = await listPublicBuildings();
  return [
    { url: `${SITE_URL}/`, changeFrequency: 'weekly', priority: 1 },
    { url: `${SITE_URL}/buildings`, changeFrequency: 'daily', priority: 0.8 },
    { url: `${SITE_URL}/pricing`, changeFrequency: 'daily', priority: 0.8 },
    ...['/offices', '/coworking', '/meeting-events', '/virtual-office', '/rooftop'].map((path) => ({
      url: `${SITE_URL}${path}`,
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    })),
    ...['/how-it-works', '/faq', '/contact', '/for-managers', '/about'].map((path) => ({
      url: `${SITE_URL}${path}`,
      changeFrequency: 'monthly' as const,
      priority: 0.6,
    })),
    ...(buildings?.items ?? []).map((b) => ({
      url: `${SITE_URL}/buildings/${b.id}`,
      lastModified: b.updatedAt,
      changeFrequency: 'daily' as const,
      priority: 0.7,
    })),
  ];
}
