import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '@/lib/api/errors';
import { applyApiErrors } from './form-errors';

describe('applyApiErrors', () => {
  it('gắn lỗi validate vào ô, phần còn lại trả về', () => {
    const setError = vi.fn();
    const error = new ApiError(400, 'BAD_REQUEST', 'x', ['email: Email không hợp lệ', 'Không có gì để cập nhật']);
    const rest = applyApiErrors<{ email: string }>(error, setError, ['email']);
    expect(setError).toHaveBeenCalledWith('email', { type: 'server', message: 'Email không hợp lệ' });
    expect(rest).toBe('Không có gì để cập nhật');
  });

  it('lỗi nghiệp vụ trả nguyên câu của backend', () => {
    const setError = vi.fn();
    const error = new ApiError(409, 'EMAIL_TAKEN', 'Email đã được sử dụng');
    expect(applyApiErrors(error, setError, [])).toBe('Email đã được sử dụng');
    expect(setError).not.toHaveBeenCalled();
  });
});
