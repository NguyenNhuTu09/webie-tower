import { QueryFailedError } from 'typeorm';

/** Lỗi vi phạm UNIQUE của MariaDB / MySQL (ER_DUP_ENTRY, errno 1062). */
export function isUniqueViolation(error: unknown): boolean {
  if (!(error instanceof QueryFailedError)) return false;
  const driverError = (error as QueryFailedError & {
    driverError?: { code?: string; errno?: number };
  }).driverError;
  return driverError?.code === 'ER_DUP_ENTRY' || driverError?.errno === 1062;
}

/** Lỗi khóa ngoại khi xóa bản ghi đang được tham chiếu (ER_ROW_IS_REFERENCED_2, errno 1451). */
export function isForeignKeyViolation(error: unknown): boolean {
  if (!(error instanceof QueryFailedError)) return false;
  const driverError = (error as QueryFailedError & {
    driverError?: { code?: string; errno?: number };
  }).driverError;
  return (
    driverError?.code === 'ER_ROW_IS_REFERENCED_2' ||
    driverError?.errno === 1451 ||
    driverError?.errno === 1452
  );
}
