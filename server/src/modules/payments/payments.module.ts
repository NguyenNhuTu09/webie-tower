import { Logger, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { env } from '../../config/env.js';
import { BookingsModule } from '../bookings/bookings.module.js';
import { NotificationsModule } from '../notifications/notifications.module.js';
import { Invoice } from './invoice.entity.js';
import { InvoicesController } from './invoices.controller.js';
import { InvoicesService } from './invoices.service.js';
import { MockCheckoutController } from './mock-checkout.controller.js';
import { MockPaymentProvider } from './mock-payment.provider.js';
import { PAYMENT_PROVIDER, type PaymentProvider } from './payment-provider.js';
import { Payment } from './payment.entity.js';
import { PaymentsController } from './payments.controller.js';
import { PaymentsService } from './payments.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([Payment, Invoice]), BookingsModule, NotificationsModule],
  controllers: [PaymentsController, InvoicesController, MockCheckoutController],
  providers: [
    PaymentsService,
    InvoicesService,
    MockPaymentProvider,
    {
      // Chọn cổng theo PAYMENT_PROVIDER. Thêm PayOS / VNPay: viết provider mới cài PaymentProvider và thêm vào đây.
      provide: PAYMENT_PROVIDER,
      inject: [MockPaymentProvider],
      useFactory: (mock: MockPaymentProvider): PaymentProvider => {
        const wanted = env().PAYMENT_PROVIDER;
        if (wanted !== mock.name) {
          new Logger('PaymentsModule').warn(
            `PAYMENT_PROVIDER=${wanted} chưa được hỗ trợ, đang dùng cổng giả lập MOCK`,
          );
        }
        return mock;
      },
    },
  ],
})
export class PaymentsModule {}
