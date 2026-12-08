import type { TokenPair } from './types';

/**
 * Lưu cặp token trong localStorage để mọi tab dùng chung một phiên.
 *
 * Refresh token của backend chỉ dùng được một lần, nên nếu mỗi tab giữ token riêng thì tab này
 * refresh xong sẽ làm token của tab kia hết hiệu lực. Dùng chung storage + khóa khi refresh
 * (xem client.ts) tránh được chuyện đó.
 */
const STORAGE_KEY = 'webie.auth';

export interface StoredTokens {
  accessToken: string;
  refreshToken: string;
  /** Thời điểm access token hết hạn, ms kể từ epoch */
  expiresAt: number;
}

type Listener = (tokens: StoredTokens | null) => void;
const listeners = new Set<Listener>();

function storage(): Storage | null {
  return typeof window === 'undefined' ? null : window.localStorage;
}

export function getTokens(): StoredTokens | null {
  const raw = storage()?.getItem(STORAGE_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as StoredTokens;
    return parsed.accessToken && parsed.refreshToken ? parsed : null;
  } catch {
    return null;
  }
}

export function setTokens(pair: TokenPair): StoredTokens {
  const tokens: StoredTokens = {
    accessToken: pair.accessToken,
    refreshToken: pair.refreshToken,
    expiresAt: Date.now() + pair.expiresIn * 1000,
  };
  storage()?.setItem(STORAGE_KEY, JSON.stringify(tokens));
  notify(tokens);
  return tokens;
}

export function clearTokens(): void {
  storage()?.removeItem(STORAGE_KEY);
  notify(null);
}

/** Báo khi token đổi (đăng nhập, refresh, đăng xuất), kể cả khi tab khác đổi. */
export function subscribeTokens(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function notify(tokens: StoredTokens | null): void {
  for (const listener of listeners) listener(tokens);
}

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key === STORAGE_KEY) notify(getTokens());
  });
}
