import { cacheLife } from 'next/cache';
import { API_URL } from './api/config';
import type { Building, BuildingDetail, Paginated, RoomDetail } from './api/types';
import { cloudinaryUrl, PHOTOS } from './media';

/** Địa chỉ công khai của frontend, dùng cho canonical, sitemap và ảnh chia sẻ. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/+$/, '');

/** Ảnh mặc định khi chia sẻ link (Facebook, Zalo...). */
export const SHARE_IMAGE = { url: cloudinaryUrl(PHOTOS.buildingCover.id, { width: 1200 }), width: 1200, alt: 'Webie Tower' };

/**
 * Đọc dữ liệu công khai từ backend phía server cho metadata và sitemap.
 * Lưu cache vài phút; backend không chạy thì trả null để trang vẫn render với tiêu đề mặc định.
 */
export async function publicGet<T>(path: string): Promise<T | null> {
  'use cache';
  cacheLife('minutes');
  try {
    const res = await fetch(`${API_URL}${path}`, { signal: AbortSignal.timeout(5000) });
    return res.ok ? ((await res.json()) as T) : null;
  } catch {
    return null;
  }
}

export function getPublicBuilding(id: number) {
  return publicGet<BuildingDetail>(`/buildings/${id}`);
}

export function getPublicRoom(id: number) {
  return publicGet<RoomDetail>(`/rooms/${id}`);
}

export function listPublicBuildings() {
  return publicGet<Paginated<Building>>('/buildings?limit=100');
}

/** Cắt mô tả cho thẻ meta (khoảng 160 ký tự, không cắt giữa từ). */
export function metaDescription(text: string, max = 160): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  return `${cut.slice(0, cut.lastIndexOf(' ') > 80 ? cut.lastIndexOf(' ') : cut.length)}…`;
}
