import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Put,
} from '@nestjs/common';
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
import { BuildingsPolicy } from '../buildings/buildings.policy.js';
import type { User } from '../users/user.entity.js';
import { RoomLayoutService } from './room-layout.service.js';
import {
  createRoomSchema,
  saveLayoutSchema,
  updateRoomSchema,
  type CreateRoom,
  type SaveLayout,
  type UpdateRoom,
} from './rooms.schemas.js';
import { RoomsService } from './rooms.service.js';

@ApiTags('Rooms')
@ApiBearerAuth()
@Controller()
export class RoomsController {
  constructor(
    private readonly rooms: RoomsService,
    private readonly layout: RoomLayoutService,
  ) {}

  @Get('floors/:floorId/rooms')
  @Authenticate({ optional: true })
  @Can.Anyone()
  @ApiOperation({
    summary:
      'Các phòng của một tầng, kèm giá và số ghế còn trống (không cần đăng nhập)',
    description: 'Phòng CLOSED chỉ Admin và Manager của tòa thấy.',
  })
  listForFloor(
    @CurrentUser() viewer: User | null,
    @Param('floorId', { schema: idParamSchema }) floorId: number,
  ) {
    return this.rooms.listForFloor(viewer, floorId);
  }

  @Get('rooms/:id')
  @Authenticate({ optional: true })
  @Can.Anyone()
  @ApiOperation({
    summary:
      'Chi tiết phòng: giá, kích thước lưới, danh sách ghế và vị trí (không cần đăng nhập)',
    description:
      'isFreeNow của từng ghế tính tại thời điểm gọi. Tình trạng theo khoảng thời gian có ở bước Availability.',
  })
  @ApiNotFoundResponse({
    description:
      'Không có, hoặc phòng CLOSED / tòa ngừng hoạt động mà người xem không có quyền',
  })
  get(
    @CurrentUser() viewer: User | null,
    @Param('id', { schema: idParamSchema }) id: number,
  ) {
    return this.rooms.getDetail(viewer, id);
  }

  @Post('floors/:floorId/rooms')
  @Can(BuildingsPolicy, 'manageAny')
  @ApiOperation({
    summary: 'Thêm phòng vào tầng (Admin; Manager chỉ tòa của mình)',
  })
  @ApiBadRequestResponse({
    description:
      'ROOM_PRICE_REQUIRED: cho thuê nguyên phòng mà chưa có mức giá nào. COMBINE_INVALID / COMBINE_NESTED: phòng gộp không hợp lệ',
  })
  @ApiForbiddenResponse({ description: 'Không quản lý tòa này' })
  create(
    @CurrentUser() viewer: User,
    @Param('floorId', { schema: idParamSchema }) floorId: number,
    @Body({ schema: createRoomSchema }) body: CreateRoom,
  ) {
    return this.rooms.create(viewer, floorId, body);
  }

  @Patch('rooms/:id')
  @Can(BuildingsPolicy, 'manageAny')
  @ApiOperation({
    summary: 'Sửa phòng: tên, sức chứa, trạng thái, cho thuê nguyên phòng, giá',
    description:
      'prices chỉ cần gửi các mức muốn đổi; gửi null để ngừng bán theo mức đó. combines thay toàn bộ danh sách phòng con (gửi [] để bỏ gộp).',
  })
  @ApiBadRequestResponse({ description: 'ROOM_PRICE_REQUIRED, COMBINE_INVALID, COMBINE_NESTED' })
  @ApiConflictResponse({ description: 'COMBINE_HAS_OVERLAP: phòng gộp và phòng con đang có booking trùng giờ' })
  @ApiForbiddenResponse({ description: 'Không quản lý tòa này' })
  update(
    @CurrentUser() viewer: User,
    @Param('id', { schema: idParamSchema }) id: number,
    @Body({ schema: updateRoomSchema }) body: UpdateRoom,
  ) {
    return this.rooms.update(viewer, id, body);
  }

  @Delete('rooms/:id')
  @HttpCode(204)
  @Can(BuildingsPolicy, 'manageAny')
  @ApiOperation({
    summary: 'Xóa phòng chưa từng có booking (xóa luôn các ghế)',
  })
  @ApiNoContentResponse({ description: 'Đã xóa' })
  @ApiConflictResponse({
    description:
      'ROOM_HAS_BOOKINGS: phòng đã có booking, hãy chuyển sang CLOSED',
  })
  async remove(
    @CurrentUser() viewer: User,
    @Param('id', { schema: idParamSchema }) id: number,
  ) {
    await this.rooms.remove(viewer, id);
  }

  @Put('rooms/:id/layout')
  @Can(BuildingsPolicy, 'manageAny')
  @ApiOperation({
    summary: 'Lưu toàn bộ sơ đồ lưới của phòng trong một lần',
    description:
      'Gửi kích thước lưới và toàn bộ ghế. Ghế có id được sửa, ghế không có id được tạo mới, ' +
      'ghế đang có mà không gửi lên bị xóa. Ghế đã từng có booking không xóa được: giữ lại và chuyển DISABLED. ' +
      'defaultSeatPrices áp cho ghế mới không gửi prices.',
  })
  @ApiBadRequestResponse({
    description:
      'Ghế ngoài lưới, trùng ô, trùng mã; SEAT_NOT_IN_ROOM: id ghế không thuộc phòng',
  })
  @ApiConflictResponse({
    description: 'SEAT_HAS_BOOKINGS: định xóa ghế đã có booking',
  })
  saveLayout(
    @CurrentUser() viewer: User,
    @Param('id', { schema: idParamSchema }) id: number,
    @Body({ schema: saveLayoutSchema }) body: SaveLayout,
  ) {
    return this.layout.save(viewer, id, body);
  }
}
