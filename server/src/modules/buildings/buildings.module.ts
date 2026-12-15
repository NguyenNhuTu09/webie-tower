import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Room } from '../rooms/room.entity.js';
import { User } from '../users/user.entity.js';
import { Building } from './building.entity.js';
import { BuildingStatsService } from './building-stats.service.js';
import { BuildingsController } from './buildings.controller.js';
import { BuildingsPolicy } from './buildings.policy.js';
import { BuildingsService } from './buildings.service.js';
import { Floor } from './floor.entity.js';
import { FloorsController } from './floors.controller.js';
import { FloorsService } from './floors.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([Building, Floor, Room, User])],
  controllers: [BuildingsController, FloorsController],
  providers: [
    BuildingsService,
    FloorsService,
    BuildingStatsService,
    BuildingsPolicy,
  ],
  // Các bước sau (phòng, ghế, đặt chỗ) dùng lại kiểm tra quyền theo tòa nhà.
  exports: [BuildingsService, BuildingsPolicy, BuildingStatsService],
})
export class BuildingsModule {}
