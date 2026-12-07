import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Put, Query } from '@nestjs/common';
import { Authenticate, CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiConflictResponse,
  ApiForbiddenResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { idParamSchema } from '../../common/id-param.js';
import type { User } from '../users/user.entity.js';
import { BuildingsPolicy } from './buildings.policy.js';
import {
  assignManagerSchema,
  createBuildingSchema,
  listBuildingsQuerySchema,
  updateBuildingSchema,
  type AssignManager,
  type CreateBuilding,
  type ListBuildingsQuery,
  type UpdateBuilding,
} from './buildings.schemas.js';
import { BuildingsService } from './buildings.service.js';

@ApiTags('Buildings')
@ApiBearerAuth()
@Controller('buildings')
export class BuildingsController {
  constructor(private readonly buildings: BuildingsService) {}

  @Get()
  @Authenticate({ optional: true })
  @Can.Anyone()
  @ApiOperation({
    summary: 'Danh sách tòa nhà (không cần đăng nhập)',
    description:
      'Khách và User chỉ thấy tòa ACTIVE. Admin lọc được theo status. ' +
      'managedOnly=true: Manager chỉ thấy tòa mình quản lý, Admin thấy mọi tòa, kể cả tòa đã ngừng. ' +
      'availableSeatCount = số ghế còn trống tại thời điểm hiện tại.',
  })
  list(
    @CurrentUser() viewer: User | null,
    @Query({ schema: listBuildingsQuerySchema }) query: ListBuildingsQuery,
  ) {
    return this.buildings.list(viewer, query);
  }

  @Get(':id')
  @Authenticate({ optional: true })
  @Can.Anyone()
  @ApiOperation({ summary: 'Chi tiết tòa nhà kèm danh sách tầng và số chỗ trống từng tầng' })
  @ApiNotFoundResponse({ description: 'Không có, hoặc tòa đã ngừng mà người xem không có quyền' })
  get(@CurrentUser() viewer: User | null, @Param('id', { schema: idParamSchema }) id: number) {
    return this.buildings.getDetail(viewer, id);
  }

  @Post()
  @Can(BuildingsPolicy, 'administer')
  @ApiOperation({ summary: 'Tạo tòa nhà (Admin)' })
  @ApiBadRequestResponse({ description: 'INVALID_MANAGER: managerId không phải Manager đang hoạt động' })
  create(@CurrentUser() viewer: User, @Body({ schema: createBuildingSchema }) body: CreateBuilding) {
    return this.buildings.create(viewer, body);
  }

  @Patch(':id')
  @Can(BuildingsPolicy, 'manageAny')
  @ApiOperation({ summary: 'Sửa tòa nhà (Admin; Manager chỉ tòa của mình, không đổi được trạng thái)' })
  @ApiForbiddenResponse({ description: 'Không quản lý tòa này, hoặc Manager đổi trạng thái' })
  update(
    @CurrentUser() viewer: User,
    @Param('id', { schema: idParamSchema }) id: number,
    @Body({ schema: updateBuildingSchema }) body: UpdateBuilding,
  ) {
    return this.buildings.update(viewer, id, body);
  }

  @Put(':id/manager')
  @Can(BuildingsPolicy, 'administer')
  @ApiOperation({ summary: 'Gán hoặc bỏ gán Manager cho tòa nhà (Admin)' })
  @ApiBadRequestResponse({ description: 'INVALID_MANAGER' })
  assignManager(
    @CurrentUser() viewer: User,
    @Param('id', { schema: idParamSchema }) id: number,
    @Body({ schema: assignManagerSchema }) body: AssignManager,
  ) {
    return this.buildings.assignManager(viewer, id, body.managerId);
  }

  @Delete(':id')
  @HttpCode(204)
  @Can(BuildingsPolicy, 'administer')
  @ApiOperation({ summary: 'Xóa tòa nhà chưa có tầng nào (Admin)' })
  @ApiNoContentResponse({ description: 'Đã xóa' })
  @ApiConflictResponse({ description: 'BUILDING_NOT_EMPTY: tòa còn tầng, hãy chuyển sang INACTIVE' })
  async remove(@Param('id', { schema: idParamSchema }) id: number) {
    await this.buildings.remove(id);
  }
}
