import { Controller, Get } from '@nestjs/common';
import { AppService, type HealthStatus } from './app.service.js';

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  // GET /api/health: dùng để kiểm tra server còn sống (PM2, Nginx, uptime monitor).
  @Get('health')
  getHealth(): HealthStatus {
    return this.appService.getHealth();
  }
}
