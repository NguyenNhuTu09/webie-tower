import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BuildingsModule } from '../buildings/buildings.module.js';
import { Floor } from '../buildings/floor.entity.js';
import { FloorPlanController } from './floor-plan.controller.js';
import { FloorPlanService } from './floor-plan.service.js';
import { RoomLayoutService } from './room-layout.service.js';
import { Room } from './room.entity.js';
import { RoomsController } from './rooms.controller.js';
import { RoomsService } from './rooms.service.js';
import { Seat } from './seat.entity.js';
import { SeatsController } from './seats.controller.js';
import { SeatsService } from './seats.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([Room, Seat, Floor]), BuildingsModule],
  controllers: [RoomsController, SeatsController, FloorPlanController],
  providers: [RoomsService, RoomLayoutService, SeatsService, FloorPlanService],
  // Bước Bookings dùng lại việc tìm phòng và kiểm tra quyền.
  exports: [RoomsService],
})
export class RoomsModule {}
