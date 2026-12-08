import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/** localStorage giả cho môi trường node. */
function installWindow() {
  const store = new Map<string, string>();
  vi.stubGlobal('window', {
    localStorage: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
      removeItem: (k: string) => void store.delete(k),
    },
    addEventListener: () => {},
  });
}

function json(status: number, body: unknown): Response {
  return new Response(body === undefined ? null : JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

async function load() {
  vi.resetModules();
  const client = await import('./client');
  const tokens = await import('./tokens');
  return { ...client, ...tokens };
}

describe('api()', () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    installWindow();
    fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('gắn query, bỏ giá trị rỗng, gửi body JSON', async () => {
    const { api } = await load();
    fetchMock.mockResolvedValue(json(200, { ok: true }));

    await api('/bookings', { method: 'POST', body: { a: 1 }, query: { page: 2, q: '', status: undefined } });

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('http://localhost:4000/api/bookings?page=2');
    expect(init.method).toBe('POST');
    expect(init.body).toBe('{"a":1}');
    expect(init.headers['Content-Type']).toBe('application/json');
  });

  it('ném ApiError với errorCode và message của backend', async () => {
    const { api } = await load();
    fetchMock.mockResolvedValue(
      json(409, { statusCode: 409, message: 'Ghế đã có người đặt', errorCode: 'SEAT_ALREADY_BOOKED' }),
    );

    await expect(api('/bookings', { method: 'POST', body: {} })).rejects.toMatchObject({
      status: 409,
      errorCode: 'SEAT_ALREADY_BOOKED',
      message: 'Ghế đã có người đặt',
    });
  });

  it('lỗi validate giữ từng dòng trong details', async () => {
    const { api } = await load();
    fetchMock.mockResolvedValue(
      json(400, { statusCode: 400, message: ['email: Email không hợp lệ'], errorCode: 'BAD_REQUEST' }),
    );

    await expect(api('/auth/login', { method: 'POST', body: {}, auth: false })).rejects.toMatchObject({
      errorCode: 'BAD_REQUEST',
      details: ['email: Email không hợp lệ'],
    });
  });

  it('lỗi mạng thành ApiError NETWORK_ERROR', async () => {
    const { api } = await load();
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));

    await expect(api('/health', { auth: false })).rejects.toMatchObject({ status: 0, errorCode: 'NETWORK_ERROR' });
  });

  it('gặp 401 thì refresh một lần rồi gửi lại với token mới', async () => {
    const { api, setTokens, getTokens } = await load();
    setTokens({ accessToken: 'old', refreshToken: 'r1', expiresIn: 900 });
    fetchMock
      .mockResolvedValueOnce(json(401, { statusCode: 401, message: 'Unauthorized', errorCode: 'UNAUTHORIZED' }))
      .mockResolvedValueOnce(json(200, { accessToken: 'new', refreshToken: 'r2', expiresIn: 900 }))
      .mockResolvedValueOnce(json(200, { id: 1 }));

    await expect(api('/auth/me')).resolves.toEqual({ id: 1 });

    expect(fetchMock.mock.calls[1][0]).toBe('http://localhost:4000/api/auth/refresh');
    expect(fetchMock.mock.calls[1][1].body).toBe('{"refreshToken":"r1"}');
    expect(fetchMock.mock.calls[2][1].headers.Authorization).toBe('Bearer new');
    expect(getTokens()?.refreshToken).toBe('r2');
  });

  it('nhiều request cùng 401 chỉ refresh một lần', async () => {
    const { api, setTokens } = await load();
    setTokens({ accessToken: 'old', refreshToken: 'r1', expiresIn: 900 });
    fetchMock.mockImplementation(async (url: string, init: RequestInit) => {
      if (url.endsWith('/auth/refresh')) return json(200, { accessToken: 'new', refreshToken: 'r2', expiresIn: 900 });
      const auth = (init.headers as Record<string, string>).Authorization;
      return auth === 'Bearer new' ? json(200, { ok: true }) : json(401, { statusCode: 401, message: 'x', errorCode: 'UNAUTHORIZED' });
    });

    await Promise.all([api('/a'), api('/b'), api('/c')]);

    const refreshCalls = fetchMock.mock.calls.filter(([url]) => String(url).endsWith('/auth/refresh'));
    expect(refreshCalls).toHaveLength(1);
  });

  it('refresh token hết hạn thì xóa phiên', async () => {
    const { api, setTokens, getTokens } = await load();
    setTokens({ accessToken: 'old', refreshToken: 'r1', expiresIn: 900 });
    fetchMock
      .mockResolvedValueOnce(json(401, { statusCode: 401, message: 'x', errorCode: 'UNAUTHORIZED' }))
      .mockResolvedValueOnce(json(401, { statusCode: 401, message: 'x', errorCode: 'INVALID_REFRESH_TOKEN' }));

    await expect(api('/auth/me')).rejects.toMatchObject({ status: 401 });
    expect(getTokens()).toBeNull();
  });

  it('access token sắp hết hạn thì refresh trước khi gửi', async () => {
    const { api, setTokens } = await load();
    setTokens({ accessToken: 'old', refreshToken: 'r1', expiresIn: 10 });
    fetchMock
      .mockResolvedValueOnce(json(200, { accessToken: 'new', refreshToken: 'r2', expiresIn: 900 }))
      .mockResolvedValueOnce(json(200, { ok: true }));

    await api('/auth/me');

    expect(fetchMock.mock.calls[0][0]).toBe('http://localhost:4000/api/auth/refresh');
    expect(fetchMock.mock.calls[1][1].headers.Authorization).toBe('Bearer new');
  });
});
