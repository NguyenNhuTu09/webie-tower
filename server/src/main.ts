import { NestFactory } from '@nestjs/core';
import { StandardSchemaValidationPipe } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module.js';

// Nạp biến môi trường từ server/.env (tính năng sẵn có của Node, không cần thư viện).
// Không có file .env thì dùng biến môi trường của hệ thống (PM2, Hostinger...).
try {
  process.loadEnvFile();
} catch {
  // Không có .env: bỏ qua.
}

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  // Mọi API nằm dưới /api, khớp với Nginx chuyển /api/* vào server.
  app.setGlobalPrefix('api');

  // Đứng sau Nginx: lấy đúng IP thật của client (log, rate limit, webhook).
  app.set('trust proxy', 1);

  // Chỉ cho phép frontend của mình gọi API. Nhiều domain thì cách nhau bằng dấu phẩy.
  app.enableCors({
    origin: (process.env.CLIENT_URL ?? 'http://localhost:3000')
      .split(',')
      .map((url) => url.trim()),
    credentials: true,
  });

  // Validate body / param theo schema (Zod, Valibot...) khai báo ở từng route.
  app.useGlobalPipes(new StandardSchemaValidationPipe());

  // Đóng kết nối DB, job... gọn gàng khi PM2 restart / tắt server.
  app.enableShutdownHooks();

  const port = Number(process.env.PORT ?? 4000);
  // Production đặt HOST=127.0.0.1 để chỉ Nginx gọi được vào server.
  const host = process.env.HOST ?? '127.0.0.1';
  await app.listen(port, host);
}
await bootstrap();
