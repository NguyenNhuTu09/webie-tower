import { Body, Controller, Get, HttpCode, Param, Post, Put, Query } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import {
  ApiBearerAuth,
  ApiConflictResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { idParamSchema } from '../../common/id-param.js';
import type { User } from '../users/user.entity.js';
import { InvoicesService } from './invoices.service.js';
import {
  invoiceBillingSchema,
  myInvoicesQuerySchema,
  type InvoiceBilling,
  type MyInvoicesQuery,
} from './payments.schemas.js';

@ApiTags('Invoices')
@ApiBearerAuth()
@Controller('invoices')
export class InvoicesController {
  constructor(private readonly invoices: InvoicesService) {}

  // Phải đứng trước :id.
  @Get('me')
  @Can.Anyone()
  @ApiOperation({ summary: 'Hóa đơn của tôi, mới nhất trước' })
  mine(@CurrentUser() viewer: User, @Query({ schema: myInvoicesQuerySchema }) query: MyInvoicesQuery) {
    return this.invoices.listMine(viewer, query);
  }

  @Get(':id')
  @Can.Anyone()
  @ApiOperation({ summary: 'Hóa đơn (chủ booking, Admin, Manager của tòa)' })
  @ApiNotFoundResponse({ description: 'Không có, hoặc không có quyền xem' })
  get(@CurrentUser() viewer: User, @Param('id', { schema: idParamSchema }) id: number) {
    return this.invoices.get(viewer, id);
  }

  @Put(':id/billing')
  @Can.Anyone()
  @ApiOperation({ summary: 'Sửa thông tin xuất hóa đơn (chủ booking, chỉ khi DRAFT)' })
  @ApiForbiddenResponse({ description: 'NOT_BOOKING_OWNER' })
  @ApiConflictResponse({ description: 'INVOICE_NOT_DRAFT' })
  updateBilling(
    @CurrentUser() viewer: User,
    @Param('id', { schema: idParamSchema }) id: number,
    @Body({ schema: invoiceBillingSchema }) body: InvoiceBilling,
  ) {
    return this.invoices.updateBilling(viewer, id, body);
  }

  @Post(':id/finalize')
  @HttpCode(200)
  @Can.Anyone()
  // Mỗi lần chốt gửi một email tới địa chỉ khách tự nhập.
  @Throttle({ default: { ttl: 60_000, limit: 5 } })
  @ApiOperation({ summary: 'Chốt bản nháp: DRAFT -> UNPAID và gửi hóa đơn qua email' })
  @ApiForbiddenResponse({ description: 'NOT_BOOKING_OWNER' })
  @ApiConflictResponse({ description: 'INVOICE_NOT_DRAFT' })
  finalize(@CurrentUser() viewer: User, @Param('id', { schema: idParamSchema }) id: number) {
    return this.invoices.finalize(viewer, id);
  }

  @Post(':id/reopen')
  @HttpCode(200)
  @Can.Anyone()
  @ApiOperation({ summary: 'Mở lại để sửa: UNPAID -> DRAFT' })
  @ApiForbiddenResponse({ description: 'NOT_BOOKING_OWNER' })
  @ApiConflictResponse({ description: 'INVOICE_NOT_UNPAID' })
  reopen(@CurrentUser() viewer: User, @Param('id', { schema: idParamSchema }) id: number) {
    return this.invoices.reopen(viewer, id);
  }
}
