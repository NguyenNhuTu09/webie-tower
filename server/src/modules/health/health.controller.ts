import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { Public } from '@nestjs/authentication';
import { SkipThrottle } from '@nestjs/throttler';
import { ApiOperation, ApiServiceUnavailableResponse, ApiTags } from '@nestjs/swagger';
import { DataSource } from 'typeorm';

export interface HealthStatus {
  status: 'ok';
  database: 'up';
  timestamp: string;
}

@ApiTags('Health')
@Public()
@SkipThrottle()
@Controller('health')
export class HealthController {
  constructor(private readonly dataSource: DataSource) {}

  @Get()
  @ApiOperation({ summary: 'Kiểm tra server và kết nối database' })
  @ApiServiceUnavailableResponse({ description: 'DATABASE_UNAVAILABLE: không kết nối được MariaDB' })
  async check(): Promise<HealthStatus> {
    try {
      await this.dataSource.query('SELECT 1');
    } catch {
      throw new ServiceUnavailableException({
        message: 'Không kết nối được database',
        errorCode: 'DATABASE_UNAVAILABLE',
      });
    }
    return { status: 'ok', database: 'up', timestamp: new Date().toISOString() };
  }
}
