import {
  Body,
  Controller,
  Get,
  Headers,
  HttpCode,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import { CurrentUser, Public } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import {
  ApiBearerAuth,
  ApiConflictResponse,
  ApiExcludeEndpoint,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { idParamSchema } from '../../common/id-param.js';
import { BuildingsPolicy } from '../buildings/buildings.policy.js';
import type { User } from '../users/user.entity.js';
import {
  markRefundedSchema,
  staffInvoicesQuerySchema,
  type MarkRefunded,
  type StaffInvoicesQuery,
} from './payments.schemas.js';
import { PaymentsService } from './payments.service.js';

@ApiTags('Payments')
@ApiBearerAuth()
@Controller()
export class PaymentsController {
  constructor(private readonly payments: PaymentsService) {}

  @Post('bookings/:id/payments')
  @Can.Anyone()
  @ApiOperation({
    summary: 'Thanh toán booking của mình: trả checkoutUrl',
    description:
      'Booking chuyển sang PENDING_PAYMENT và được giữ chỗ thêm BOOKING_HOLD_MINUTES phút. ' +
      'Gọi lại khi đang có lần thanh toán chờ thì trả lại lần đó. ' +
      'Với cổng MOCK, mở checkoutUrl trên trình duyệt (hoặc gọi POST /api/payments/mock/{orderCode}/complete) để giả lập kết quả.',
  })
  @ApiForbiddenResponse({ description: 'NOT_BOOKING_OWNER' })
  @ApiConflictResponse({ description: 'BOOKING_NOT_PAYABLE, HOLD_EXPIRED' })
  start(
    @CurrentUser() viewer: User,
    @Param('id', { schema: idParamSchema }) id: number,
  ) {
    return this.payments.start(viewer, id);
  }

  @Get('bookings/:id/payments')
  @Can.Anyone()
  @ApiOperation({
    summary: 'Lịch sử thanh toán của booking (chủ, Admin, Manager của tòa)',
  })
  @ApiNotFoundResponse({ description: 'Không có, hoặc không có quyền xem' })
  list(
    @CurrentUser() viewer: User,
    @Param('id', { schema: idParamSchema }) id: number,
  ) {
    return this.payments.listForBooking(viewer, id);
  }

  @Post('payments/:id/mark-refunded')
  @HttpCode(200)
  @Can.Anyone()
  @ApiOperation({
    summary:
      'Ghi nhận đã hoàn tiền thủ công (Admin; Manager trong tòa của mình)',
    description:
      'Dùng cho lần thanh toán có refundRequired = true, thường là booking đã bị hủy sau khi trả tiền.',
  })
  @ApiNotFoundResponse({ description: 'Không có, hoặc không có quyền' })
  @ApiConflictResponse({ description: 'PAYMENT_NOT_REFUNDABLE' })
  markRefunded(
    @CurrentUser() viewer: User,
    @Param('id', { schema: idParamSchema }) id: number,
    @Body({ schema: markRefundedSchema }) body: MarkRefunded,
  ) {
    return this.payments.markRefunded(viewer, id, body.note);
  }

  @Get('invoices')
  @Can(BuildingsPolicy, 'manageAny')
  @ApiOperation({
    summary: 'Danh sách hóa đơn (Admin: mọi tòa; Manager: tòa của mình)',
    description:
      'Mới nhất trước. Lọc theo tòa, tình trạng tiền, ngày lập (from / to); q tìm theo số hóa đơn, email hoặc họ tên khách. ' +
      'totals là tổng tiền của mọi hóa đơn khớp bộ lọc, không chỉ trang đang xem.',
  })
  @ApiForbiddenResponse({ description: 'Không phải Admin / Manager' })
  listInvoices(
    @CurrentUser() viewer: User,
    @Query({ schema: staffInvoicesQuerySchema }) query: StaffInvoicesQuery,
  ) {
    return this.payments.listInvoices(viewer, query);
  }

  @Get('invoices/:id')
  @Can.Anyone()
  @ApiOperation({ summary: 'Hóa đơn (chủ booking, Admin, Manager của tòa)' })
  @ApiNotFoundResponse({ description: 'Không có, hoặc không có quyền xem' })
  invoice(
    @CurrentUser() viewer: User,
    @Param('id', { schema: idParamSchema }) id: number,
  ) {
    return this.payments.getInvoice(viewer, id);
  }

  /** Cổng thanh toán gọi về; không cần đăng nhập, bảo vệ bằng chữ ký. */
  @Post('payments/webhook/:provider')
  @HttpCode(200)
  @Public()
  @ApiExcludeEndpoint()
  webhook(
    @Param('provider') provider: string,
    @Body() body: unknown,
    @Headers() headers: Record<string, string | string[] | undefined>,
  ) {
    return this.payments.handleWebhook(provider, body, headers);
  }
}
