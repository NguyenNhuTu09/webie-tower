import { QueryFailedError } from 'typeorm';

/** Lỗi vi phạm UNIQUE của MariaDB / MySQL (ER_DUP_ENTRY, errno 1062). */
export function isUniqueViolation(error: unknown): boolean {
  if (!(error instanceof QueryFailedError)) return false;
  const driverError = (error as QueryFailedError & {
    driverError?: { code?: string; errno?: number };
  }).driverError;
  return driverError?.code === 'ER_DUP_ENTRY' || driverError?.errno === 1062;
}
