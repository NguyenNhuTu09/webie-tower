import { z } from 'zod';

/** Id trong đường dẫn (/users/:id): chuỗi -> số nguyên dương, sai thì 400. */
export const idParamSchema = z.coerce
  .number('Id không hợp lệ')
  .int('Id không hợp lệ')
  .positive('Id không hợp lệ');
