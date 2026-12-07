import './load-env.js';
import { NestFactory } from '@nestjs/core';
import { StandardSchemaValidationPipe } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module.js';
import { env, isSwaggerEnabled } from './config/env.js';

async function bootstrap() {
  const config = env();
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  // Mọi API nằm dưới /api, khớp với Nginx chuyển /api/* vào server.
  app.setGlobalPrefix('api');

  // Đứng sau Nginx: lấy đúng IP thật của client (log, rate limit, webhook).
  app.set('trust proxy', 1);

  // Chỉ cho phép frontend của mình gọi API. Nhiều domain thì cách nhau bằng dấu phẩy.
  app.enableCors({
    origin: config.CLIENT_URL.split(',').map((url) => url.trim()),
    credentials: true,
  });

  // Validate body / query / param theo schema Zod khai báo ở từng route.
  app.useGlobalPipes(new StandardSchemaValidationPipe());

  // Đóng kết nối database gọn gàng khi PM2 restart / tắt server.
  app.enableShutdownHooks();

  if (isSwaggerEnabled()) {
    const document = new DocumentBuilder()
      .setTitle('Webie Tower API')
      .setDescription(
        'API quản lý tòa nhà và đặt chỗ ngồi. Đăng nhập ở POST /api/auth/login, ' +
          'rồi bấm Authorize và dán accessToken để gọi các API cần quyền.',
      )
      .setVersion('1.0')
      .addBearerAuth()
      .build();
    SwaggerModule.setup('api/docs', app, () => SwaggerModule.createDocument(app, document), {
      jsonDocumentUrl: 'api/docs-json',
      swaggerOptions: { persistAuthorization: true },
    });
  }

  await app.listen(config.PORT, config.HOST);
}

// Không dùng `await` ở cấp ngoài cùng: Hostinger nạp file entry bằng require(),
// mà require() không nạp được module ESM có top-level await (ERR_REQUIRE_ASYNC_MODULE).
bootstrap().catch((error: unknown) => {
  console.error('Không khởi động được server:', error);
  process.exit(1);
});
