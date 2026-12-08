import { Body, Controller, Param, Patch } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import {
  ApiBearerAuth,
  ApiConflictResponse,
  ApiForbiddenResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { idParamSchema } from '../../common/id-param.js';
import { BuildingsPolicy } from '../buildings/buildings.policy.js';
import type { User } from '../users/user.entity.js';
import { updateSeatSchema, type UpdateSeat } from './rooms.schemas.js';
import { SeatsService } from './seats.service.js';

@ApiTags('Seats')
@ApiBearerAuth()
@Controller('seats')
export class SeatsController {
  constructor(private readonly seats: SeatsService) {}

  @Patch(':id')
  @Can(BuildingsPolicy, 'manageAny')
  @ApiOperation({
    summary: 'Sửa một ghế: mã, trạng thái (bảo trì / ngừng), giá riêng',
    description:
      'Vị trí ghế đổi qua PUT /rooms/:id/layout. prices chỉ cần gửi các mức muốn đổi.',
  })
  @ApiForbiddenResponse({ description: 'Không quản lý tòa này' })
  @ApiConflictResponse({
    description: 'SEAT_CODE_TAKEN: mã ghế đã có trong phòng',
  })
  update(
    @CurrentUser() viewer: User,
    @Param('id', { schema: idParamSchema }) id: number,
    @Body({ schema: updateSeatSchema }) body: UpdateSeat,
  ) {
    return this.seats.update(viewer, id, body);
  }
}
