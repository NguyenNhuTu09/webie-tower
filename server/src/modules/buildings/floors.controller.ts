import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post } from '@nestjs/common';
import { Authenticate, CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import {
  ApiBearerAuth,
  ApiConflictResponse,
  ApiForbiddenResponse,
  ApiNoContentResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { idParamSchema } from '../../common/id-param.js';
import type { User } from '../users/user.entity.js';
import { BuildingsPolicy } from './buildings.policy.js';
import {
  createFloorSchema,
  updateFloorSchema,
  type CreateFloor,
  type UpdateFloor,
} from './buildings.schemas.js';
import { FloorsService } from './floors.service.js';

@ApiTags('Floors')
@ApiBearerAuth()
@Controller()
export class FloorsController {
  constructor(private readonly floors: FloorsService) {}

  @Get('buildings/:buildingId/floors')
  @Authenticate({ optional: true })
  @Can.Anyone()
  @ApiOperation({ summary: 'Các tầng của tòa nhà, kèm số phòng, số ghế và số ghế còn trống' })
  list(
    @CurrentUser() viewer: User | null,
    @Param('buildingId', { schema: idParamSchema }) buildingId: number,
  ) {
    return this.floors.listForBuilding(viewer, buildingId);
  }

  @Post('buildings/:buildingId/floors')
  @Can(BuildingsPolicy, 'manageAny')
  @ApiOperation({ summary: 'Thêm tầng (Admin; Manager chỉ tòa của mình)' })
  @ApiConflictResponse({ description: 'FLOOR_NUMBER_TAKEN: số tầng đã có trong tòa' })
  @ApiForbiddenResponse({ description: 'Không quản lý tòa này' })
  create(
    @CurrentUser() viewer: User,
    @Param('buildingId', { schema: idParamSchema }) buildingId: number,
    @Body({ schema: createFloorSchema }) body: CreateFloor,
  ) {
    return this.floors.create(viewer, buildingId, body);
  }

  @Patch('floors/:id')
  @Can(BuildingsPolicy, 'manageAny')
  @ApiOperation({ summary: 'Sửa số tầng / tên tầng' })
  @ApiConflictResponse({ description: 'FLOOR_NUMBER_TAKEN' })
  update(
    @CurrentUser() viewer: User,
    @Param('id', { schema: idParamSchema }) id: number,
    @Body({ schema: updateFloorSchema }) body: UpdateFloor,
  ) {
    return this.floors.update(viewer, id, body);
  }

  @Delete('floors/:id')
  @HttpCode(204)
  @Can(BuildingsPolicy, 'manageAny')
  @ApiOperation({ summary: 'Xóa tầng chưa có phòng' })
  @ApiNoContentResponse({ description: 'Đã xóa' })
  @ApiConflictResponse({ description: 'FLOOR_NOT_EMPTY: tầng còn phòng' })
  async remove(@CurrentUser() viewer: User, @Param('id', { schema: idParamSchema }) id: number) {
    await this.floors.remove(viewer, id);
  }
}
