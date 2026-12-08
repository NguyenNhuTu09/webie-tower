import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { NotificationsModule } from '../notifications/notifications.module.js';
import { JobsController } from './jobs.controller.js';
import { JobsService } from './jobs.service.js';

@Module({
  imports: [ScheduleModule.forRoot(), NotificationsModule],
  controllers: [JobsController],
  providers: [JobsService],
})
export class JobsModule {}
