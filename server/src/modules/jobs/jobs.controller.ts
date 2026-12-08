import { timingSafeEqual } from 'node:crypto';
import {
  Controller,
  Headers,
  HttpCode,
  NotFoundException,
  Post,
} from '@nestjs/common';
import { Authenticate, CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { SkipThrottle } from '@nestjs/throttler';
import {
  ApiBearerAuth,
  ApiHeader,
  ApiNotFoundResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { env } from '../../config/env.js';
import { UserRole, type User } from '../users/user.entity.js';
import { JobsService } from './jobs.service.js';

@ApiTags('Jobs')
@ApiBearerAuth()
@Controller('internal/jobs')
export class JobsController {
  constructor(private readonly jobs: JobsService) {}

  @Post('run')
  @HttpCode(200)
  @SkipThrottle()
  @Authenticate({ optional: true })
  @Can.Anyone()
  @ApiOperation({
    summary:
      'Chạy các job định kỳ một lần (Cron Jobs gọi mỗi phút, hoặc Admin bấm thử)',
    description:
      'Hủy giữ chỗ quá hạn, chuyển booking đã hết thời gian sang EXPIRED, gửi email xác nhận còn thiếu và email nhắc gia hạn. ' +
      'Cron gọi kèm header X-Cron-Secret = CRON_SECRET; Admin đăng nhập thì không cần header.',
  })
  @ApiHeader({ name: 'X-Cron-Secret', required: false })
  @ApiNotFoundResponse({ description: 'Sai khóa và không phải Admin' })
  run(
    @CurrentUser() viewer: User | null,
    @Headers('x-cron-secret') secret: string | undefined,
  ) {
    if (viewer?.role !== UserRole.ADMIN && !secretMatches(secret)) {
      // 404 thay vì 401 để không lộ đường dẫn nội bộ.
      throw new NotFoundException();
    }
    return this.jobs.runAll();
  }
}

function secretMatches(given: string | undefined): boolean {
  const expected = env().CRON_SECRET;
  if (!expected || !given) return false;
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}
