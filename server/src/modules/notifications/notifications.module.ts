import { Logger, Module } from '@nestjs/common';
import { LogMailTransport, MailModule, SmtpTransport } from '@nestjs/mail';
import { env } from '../../config/env.js';
import { NotificationsService } from './notifications.service.js';

@Module({
  imports: [
    MailModule.forRootAsync({
      isGlobal: false,
      useFactory: () => {
        const config = env();
        if (!config.SMTP_HOST) {
          new Logger('Mail').log(
            'SMTP_HOST trống: email không gửi thật, chỉ in ra log',
          );
        }
        return {
          from: config.MAIL_FROM,
          transport: config.SMTP_HOST
            ? new SmtpTransport({
                host: config.SMTP_HOST,
                port: config.SMTP_PORT,
                secure: config.SMTP_PORT === 465,
                auth:
                  config.SMTP_USER && config.SMTP_PASSWORD
                    ? { user: config.SMTP_USER, pass: config.SMTP_PASSWORD }
                    : undefined,
              })
            : new LogMailTransport({ body: true }),
        };
      },
    }),
  ],
  providers: [NotificationsService],
  exports: [NotificationsService],
})
export class NotificationsModule {}
