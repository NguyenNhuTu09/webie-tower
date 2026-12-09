import type { MetadataRoute } from 'next';
import { listPublicBuildings, SITE_URL } from '@/lib/seo';

/** Trang chủ, danh sách tòa và từng tòa đang hoạt động (đọc từ backend, cache vài phút). */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const buildings = await listPublicBuildings();
  return [
    { url: `${SITE_URL}/`, changeFrequency: 'weekly', priority: 1 },
    { url: `${SITE_URL}/buildings`, changeFrequency: 'daily', priority: 0.8 },
    ...(buildings?.items ?? []).map((b) => ({
      url: `${SITE_URL}/buildings/${b.id}`,
      lastModified: b.updatedAt,
      changeFrequency: 'daily' as const,
      priority: 0.7,
    })),
  ];
}
