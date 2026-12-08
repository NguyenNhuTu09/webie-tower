import type { FieldValues, Path, UseFormSetError } from 'react-hook-form';
import { ApiError } from '@/lib/api/errors';

/**
 * Gắn lỗi validate của backend ("email: Email không hợp lệ") vào đúng ô trong form.
 * Trả về câu lỗi chung còn lại (không gắn được vào ô nào) để hiện trên form, hoặc null.
 */
export function applyApiErrors<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
  fields: readonly Path<T>[],
): string | null {
  if (!(error instanceof ApiError)) return 'Có lỗi xảy ra, vui lòng thử lại.';
  if (error.errorCode !== 'BAD_REQUEST' || error.details.length === 0) return error.message;

  const rest: string[] = [];
  for (const line of error.details) {
    const match = /^([\w.]+):\s*(.+)$/.exec(line);
    const field = match?.[1] as Path<T> | undefined;
    if (field && match && fields.includes(field)) {
      setError(field, { type: 'server', message: match[2] });
    } else {
      rest.push(line);
    }
  }
  return rest.length ? rest.join('. ') : null;
}
