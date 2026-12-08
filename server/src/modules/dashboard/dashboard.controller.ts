import { Controller, Get, Query } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import {
  ApiBearerAuth,
  ApiForbiddenResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { BuildingsPolicy } from '../buildings/buildings.policy.js';
import type { User } from '../users/user.entity.js';
import {
  expiringQuerySchema,
  revenueQuerySchema,
  summaryQuerySchema,
  type ExpiringQuery,
  type RevenueQuery,
  type SummaryQuery,
} from './dashboard.schemas.js';
import { DashboardService } from './dashboard.service.js';

@ApiTags('Dashboard')
@ApiBearerAuth()
@ApiForbiddenResponse({
  description:
    'Không phải Admin / Manager, hoặc Manager chọn tòa không phải của mình',
})
@Can(BuildingsPolicy, 'manageAny')
@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboard: DashboardService) {}

  @Get('summary')
  @ApiOperation({
    summary:
      'Tổng quan: tỷ lệ lấp đầy, doanh thu, booking theo trạng thái (Admin: toàn hệ thống; Manager: tòa của mình)',
    description:
      'from / to: YYYY-MM-DD giờ Việt Nam, tính cả hai ngày; bỏ trống là từ đầu tháng này đến hôm nay. ' +
      'occupancyRateNow tính tại thời điểm gọi; occupancyRateInRange = ghế-ngày đã bán / ghế-ngày có thể bán trong khoảng.',
  })
  summary(
    @CurrentUser() viewer: User,
    @Query({ schema: summaryQuerySchema }) query: SummaryQuery,
  ) {
    return this.dashboard.summary(viewer, query);
  }

  @Get('revenue')
  @ApiOperation({
    summary:
      'Doanh thu theo tháng hoặc ngày (thanh toán thành công, giờ Việt Nam)',
    description:
      'groupBy=month bỏ trống from: từ đầu năm nay. Kỳ không có doanh thu trả về 0 để vẽ biểu đồ.',
  })
  revenue(
    @CurrentUser() viewer: User,
    @Query({ schema: revenueQuerySchema }) query: RevenueQuery,
  ) {
    return this.dashboard.revenue(viewer, query);
  }

  @Get('expiring')
  @ApiOperation({
    summary:
      'Booking đang thuê sắp hết hạn trong N ngày tới (mặc định 7), kèm trạng thái gia hạn và đã nhắc chưa',
  })
  expiring(
    @CurrentUser() viewer: User,
    @Query({ schema: expiringQuerySchema }) query: ExpiringQuery,
  ) {
    return this.dashboard.expiring(viewer, query);
  }
}
