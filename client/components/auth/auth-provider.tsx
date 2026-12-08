'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useSyncExternalStore, type ReactNode } from 'react';
import { authApi, clearTokens, getTokens, setTokens, subscribeTokens, type AuthResponse, type User } from '@/lib/api';

export type AuthStatus = 'loading' | 'authenticated' | 'anonymous' | 'error';

interface AuthContextValue {
  status: AuthStatus;
  user: User | null;
  login: (body: authApi.LoginBody) => Promise<User>;
  register: (body: authApi.RegisterBody) => Promise<User>;
  logout: () => Promise<void>;
  /** Cập nhật user trong bộ nhớ sau khi sửa hồ sơ */
  setUser: (user: User) => void;
  /** Thử tải lại GET /auth/me (khi lỗi mạng) */
  retry: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const ME_QUERY_KEY = ['auth', 'me'] as const;

function hasTokensSnapshot(): boolean {
  return getTokens() !== null;
}

/**
 * Giữ người dùng đang đăng nhập (GET /auth/me) cho toàn app.
 * Token nằm trong localStorage nên lúc render trên server luôn coi là "loading"; trình duyệt mới biết đã đăng nhập hay chưa.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  // Server: false (chưa biết). Trình duyệt: theo localStorage, cập nhật khi đăng nhập / đăng xuất ở tab khác.
  const hydrated = useSyncExternalStore(noopSubscribe, () => true, () => false);
  const hasTokens = useSyncExternalStore(subscribeTokens, hasTokensSnapshot, () => false);

  const me = useQuery({
    queryKey: ME_QUERY_KEY,
    queryFn: ({ signal }) => authApi.getMe(signal),
    enabled: hasTokens,
    staleTime: 5 * 60_000,
  });

  // Phiên vừa mất (đăng xuất ở tab khác, refresh token hết hạn): bỏ dữ liệu của người dùng cũ.
  // resetQueries (không phải removeQueries) để query đang hiển thị tự tải lại thay vì bị treo ở trạng thái chờ.
  const hadTokens = useRef(false);
  useEffect(() => {
    if (!hydrated) return;
    if (hadTokens.current && !hasTokens) void queryClient.resetQueries();
    hadTokens.current = hasTokens;
  }, [hydrated, hasTokens, queryClient]);

  let status: AuthStatus;
  if (!hydrated) status = 'loading';
  else if (!hasTokens) status = 'anonymous';
  else if (me.data) status = 'authenticated';
  else if (me.isError) status = 'error';
  else status = 'loading';

  const accept = useCallback(
    (response: AuthResponse): User => {
      setTokens(response);
      queryClient.setQueryData(ME_QUERY_KEY, response.user);
      return response.user;
    },
    [queryClient],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      status,
      user: status === 'authenticated' ? (me.data ?? null) : null,
      login: async (body) => accept(await authApi.login(body)),
      register: async (body) => accept(await authApi.register(body)),
      logout: async () => {
        const tokens = getTokens();
        if (tokens) {
          // Thu hồi refresh token trên server (API cần access token nên gọi trước khi xóa phiên).
          // Lỗi cũng không sao: phía trình duyệt vẫn xóa phiên ngay sau đó.
          await authApi.logout(tokens.refreshToken).catch(() => undefined);
        }
        clearTokens();
        queryClient.clear();
      },
      setUser: (user) => queryClient.setQueryData(ME_QUERY_KEY, user),
      retry: () => void me.refetch(),
    }),
    [status, me, accept, queryClient],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

function noopSubscribe(): () => void {
  return () => {};
}

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth phải nằm trong <AuthProvider>');
  return value;
}
