import { API_URL } from './config';
import { ApiError } from './errors';
import { clearTokens, getTokens, setTokens, type StoredTokens } from './tokens';
import type { TokenPair } from './types';

type QueryValue = string | number | boolean | null | undefined;

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  /** Gửi dạng JSON */
  body?: unknown;
  /** Bỏ qua giá trị null / undefined / '' */
  query?: Record<string, QueryValue>;
  /** false: không gắn token (đăng nhập, đăng ký, refresh). Mặc định gắn nếu đang đăng nhập. */
  auth?: boolean;
  signal?: AbortSignal;
}

/** Làm mới access token sớm hơn hạn thật một chút để không gửi request bằng token sắp hết hạn. */
const EXPIRY_MARGIN_MS = 30_000;

/**
 * Gọi API backend. Trả body JSON (hoặc undefined khi 204), ném ApiError khi lỗi.
 *
 * Khi đang đăng nhập: access token sắp hết hạn thì refresh trước; nếu vẫn bị 401 thì refresh
 * một lần rồi gửi lại. Refresh thất bại thì xóa phiên (người dùng phải đăng nhập lại).
 */
export async function api<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const useAuth = options.auth !== false;
  let tokens = useAuth ? getTokens() : null;

  if (tokens && tokens.expiresAt - EXPIRY_MARGIN_MS <= Date.now()) {
    tokens = await refreshTokens(tokens);
  }

  let response = await send(path, options, tokens?.accessToken);

  if (response.status === 401 && tokens) {
    const refreshed = await refreshTokens(tokens);
    if (refreshed) response = await send(path, options, refreshed.accessToken);
  }

  return parse<T>(response);
}

function buildUrl(path: string, query?: Record<string, QueryValue>): string {
  const url = `${API_URL}${path.startsWith('/') ? path : `/${path}`}`;
  if (!query) return url;
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === null || value === undefined || value === '') continue;
    params.append(key, String(value));
  }
  const search = params.toString();
  return search ? `${url}?${search}` : url;
}

async function send(path: string, options: RequestOptions, accessToken?: string): Promise<Response> {
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (options.body !== undefined) headers['Content-Type'] = 'application/json';
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;

  try {
    return await fetch(buildUrl(path, options.query), {
      method: options.method ?? 'GET',
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      signal: options.signal,
      cache: 'no-store',
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error;
    throw ApiError.network(error);
  }
}

async function parse<T>(response: Response): Promise<T> {
  const text = await response.text();
  let body: unknown = undefined;
  if (text) {
    try {
      body = JSON.parse(text);
    } catch {
      body = text;
    }
  }
  if (!response.ok) throw ApiError.fromBody(response.status, body);
  return body as T;
}

let inFlight: Promise<StoredTokens | null> | null = null;

/**
 * Đổi refresh token lấy cặp token mới. Chỉ một lần refresh chạy cùng lúc trong một tab;
 * giữa các tab dùng Web Locks nếu trình duyệt có. Trong khóa, nếu thấy tab khác đã refresh
 * (token trong storage đã khác token cũ) thì dùng luôn token mới, không refresh nữa.
 */
export function refreshTokens(stale: StoredTokens): Promise<StoredTokens | null> {
  inFlight ??= withLock(() => doRefresh(stale)).finally(() => {
    inFlight = null;
  });
  return inFlight;
}

async function doRefresh(stale: StoredTokens): Promise<StoredTokens | null> {
  const current = getTokens();
  if (!current) return null;
  if (current.accessToken !== stale.accessToken && current.expiresAt - EXPIRY_MARGIN_MS > Date.now()) {
    return current;
  }

  const response = await send('/auth/refresh', {
    method: 'POST',
    body: { refreshToken: current.refreshToken },
  });
  if (!response.ok) {
    // 401 INVALID_REFRESH_TOKEN: phiên đã hết hoặc bị thu hồi. Lỗi khác (mạng, 5xx) thì giữ phiên để thử lại sau.
    if (response.status === 401 || response.status === 400) clearTokens();
    return null;
  }
  return setTokens((await response.json()) as TokenPair);
}

async function withLock<T>(task: () => Promise<T>): Promise<T> {
  if (typeof navigator !== 'undefined' && navigator.locks) {
    return navigator.locks.request('webie.auth.refresh', task);
  }
  return task();
}
