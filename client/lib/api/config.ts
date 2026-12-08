/** Địa chỉ API backend (gồm tiền tố /api). Gắn cứng lúc build vì là biến NEXT_PUBLIC_. */
export const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api').replace(/\/+$/, '');
