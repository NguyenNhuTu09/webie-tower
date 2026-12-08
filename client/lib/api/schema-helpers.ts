import type { paths } from './schema';

/**
 * Lấy kiểu body / query gửi lên từ schema.d.ts (sinh từ Swagger), theo đường dẫn không có tiền tố /api.
 *
 *   type LoginBody = RequestBody<'/auth/login', 'post'>;
 *   type StaffBookingsQuery = QueryParams<'/bookings', 'get'>;
 */
type ApiPath = keyof paths extends `/api${infer P}` ? P : never;
type Method = 'get' | 'post' | 'put' | 'patch' | 'delete';
type Operation<P extends ApiPath, M extends Method> = NonNullable<paths[`/api${P}`][M]>;

export type RequestBody<P extends ApiPath, M extends Method> =
  Operation<P, M> extends { requestBody?: { content: { 'application/json': infer B } } } ? B : never;

export type QueryParams<P extends ApiPath, M extends Method> =
  Operation<P, M> extends { parameters: { query?: infer Q } } ? NonNullable<Q> : never;
