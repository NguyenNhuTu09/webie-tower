import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { Authenticate, CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiForbiddenResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { idParamSchema } from '../../common/id-param.js';
import { BuildingsPolicy } from '../buildings/buildings.policy.js';
import type { User } from '../users/user.entity.js';
import { importFloorPlanSchema, type ImportFloorPlan } from './floor-plan.schemas.js';
import { FloorPlanService } from './floor-plan.service.js';

@ApiTags('Floors')
@ApiBearerAuth()
@Controller('floors/:id/plan')
export class FloorPlanController {
  constructor(private readonly plans: FloorPlanService) {}

  @Get()
  @Authenticate({ optional: true })
  @Can.Anyone()
  @ApiOperation({
    summary: 'Sơ đồ ảnh của tầng: ảnh, nhãn, phòng (vùng bấm) và ghế (điểm) kèm trạng thái trống hiện tại',
  })
  get(@CurrentUser() viewer: User | null, @Param('id', { schema: idParamSchema }) id: number) {
    return this.plans.get(viewer, id);
  }

  @Post('import')
  @Can(BuildingsPolicy, 'manageAny')
  @ApiOperation({
    summary: 'Nhập file toạ độ xuất từ Blender cho tầng',
    description:
      'units[].id ghép với phòng có planKey trùng; seats[] gán lần lượt cho ghế của phòng theo thứ tự mã ghế ' +
      '(seatRoom chọn phòng khi tầng có nhiều phòng có ghế). Phần không ghép được trả trong báo cáo, không báo lỗi.',
  })
  @ApiBadRequestResponse({
    description: 'PLAN_IMAGE_REQUIRED, SEAT_ROOM_REQUIRED, SEAT_ROOM_NOT_FOUND',
  })
  @ApiForbiddenResponse({ description: 'Không quản lý tòa này' })
  import(
    @CurrentUser() viewer: User,
    @Param('id', { schema: idParamSchema }) id: number,
    @Body({ schema: importFloorPlanSchema }) body: ImportFloorPlan,
  ) {
    return this.plans.import(viewer, id, body);
  }
}
