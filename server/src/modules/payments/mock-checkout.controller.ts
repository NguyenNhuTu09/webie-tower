import {
  Body,
  Controller,
  Get,
  Header,
  HttpCode,
  NotFoundException,
  Param,
  Post,
} from '@nestjs/common';
import { Public } from '@nestjs/authentication';
import { ApiExcludeEndpoint, ApiOperation, ApiTags } from '@nestjs/swagger';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { env } from '../../config/env.js';
import { MockPaymentProvider } from './mock-payment.provider.js';
import { Payment } from './payment.entity.js';
import { mockCompleteSchema, type MockComplete } from './payments.schemas.js';
import { PaymentsService } from './payments.service.js';

/** Cổng thanh toán giả lập cho bản demo. Không có tiền thật đi qua đây. */
@ApiTags('Payments (MOCK)')
@Controller('payments/mock')
export class MockCheckoutController {
  constructor(
    private readonly payments: PaymentsService,
    private readonly mock: MockPaymentProvider,
    @InjectRepository(Payment)
    private readonly paymentRepo: Repository<Payment>,
  ) {}

  @Post(':orderCode/complete')
  @HttpCode(200)
  @Public()
  @ApiOperation({
    summary: 'Giả lập kết quả thanh toán (chỉ khi PAYMENT_PROVIDER=MOCK)',
    description:
      'Server tự tạo một webhook đã ký giống cổng thật và xử lý qua đúng luồng webhook: ' +
      'SUCCESS kích hoạt booking và phát hành hóa đơn, FAILED đánh dấu lần thanh toán thất bại.',
  })
  async complete(
    @Param('orderCode') orderCode: string,
    @Body({ schema: mockCompleteSchema }) body: MockComplete,
  ) {
    const payment = await this.findMockPayment(orderCode);
    const webhook = this.mock.buildWebhook(
      payment.orderCode,
      Number(payment.amount),
      body.result === 'SUCCESS' ? 'PAID' : 'FAILED',
    );
    const result = await this.payments.handleWebhook(this.mock.name, webhook);
    return {
      ...result,
      orderCode,
      returnUrl: returnUrl(orderCode, body.result, payment.bookingId),
    };
  }

  @Get('checkout/:orderCode')
  @Public()
  @Header('Content-Type', 'text/html; charset=utf-8')
  @Header('Cache-Control', 'no-store')
  @ApiExcludeEndpoint()
  async page(@Param('orderCode') orderCode: string): Promise<string> {
    const payment = await this.findMockPayment(orderCode);
    return checkoutPage(payment);
  }

  private async findMockPayment(orderCode: string): Promise<Payment> {
    const payment = await this.paymentRepo.findOneBy({
      orderCode,
      provider: this.mock.name,
    });
    if (!payment) throw new NotFoundException('Không tìm thấy đơn thanh toán');
    return payment;
  }
}

function returnUrl(
  orderCode: string,
  result: string,
  bookingId: number,
): string | null {
  const base = env().PAYMENT_RETURN_URL;
  if (!base) return null;
  const url = new URL(base);
  url.searchParams.set('orderCode', orderCode);
  url.searchParams.set('result', result);
  // Trang kết quả của frontend dùng bookingId để hỏi lại trạng thái thật.
  url.searchParams.set('bookingId', String(bookingId));
  return url.toString();
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

function checkoutPage(payment: Payment): string {
  const amount = new Intl.NumberFormat('vi-VN').format(Number(payment.amount));
  const code = escapeHtml(payment.orderCode);
  return `<!DOCTYPE html>
<html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Thanh toán giả lập · Webie Tower</title>
<style>
  body{font-family:system-ui,sans-serif;background:#f4f5f7;margin:0;display:grid;place-items:center;min-height:100vh;color:#1f2328}
  main{background:#fff;border-radius:12px;padding:28px;max-width:380px;width:calc(100% - 32px);box-shadow:0 2px 12px #0001}
  h1{font-size:18px;margin:0 0 4px} .note{color:#8a5a00;background:#fff6e0;padding:8px 10px;border-radius:8px;font-size:13px}
  dl{display:grid;grid-template-columns:auto 1fr;gap:6px 12px;font-size:14px} dt{color:#656d76} dd{margin:0;font-weight:600}
  button{width:100%;padding:12px;border:0;border-radius:8px;font-size:15px;margin-top:10px;cursor:pointer}
  .ok{background:#1a7f37;color:#fff}.fail{background:#eaeef2;color:#cf222e} #out{margin-top:14px;font-size:14px}
</style></head><body><main>
<h1>Cổng thanh toán giả lập</h1>
<p class="note">Bản demo: không có tiền thật. Chọn kết quả để thử luồng thanh toán.</p>
<dl><dt>Mã đơn</dt><dd>${code}</dd><dt>Booking</dt><dd>#${payment.bookingId}</dd>
<dt>Số tiền</dt><dd>${amount} ₫</dd><dt>Trạng thái</dt><dd id="status">${escapeHtml(payment.status)}</dd></dl>
<button class="ok" data-result="SUCCESS">Thanh toán thành công</button>
<button class="fail" data-result="FAILED">Thanh toán thất bại</button>
<div id="out"></div>
<script>
document.querySelectorAll('button').forEach(function (btn) {
  btn.addEventListener('click', async function () {
    var out = document.getElementById('out');
    out.textContent = 'Đang xử lý...';
    var res = await fetch(location.pathname.replace('/checkout/', '/') + '/complete', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ result: btn.dataset.result })
    });
    var data = await res.json();
    out.textContent = res.ok ? 'Kết quả: ' + data.outcome : 'Lỗi: ' + data.message;
    if (res.ok && data.returnUrl) {
      var a = document.createElement('a'); a.href = data.returnUrl; a.textContent = ' Quay lại ứng dụng';
      out.appendChild(a);
    }
  });
});
</script></main></body></html>`;
}
