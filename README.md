# Webie Tower

Ứng dụng quản lý tòa nhà và đặt chỗ ngồi: quản lý tòa nhà, tầng, phòng, sơ đồ ghế; khách thuê đặt ghế hoặc thuê nguyên phòng theo ngày / tuần / tháng / năm và thanh toán trực tuyến.

## Cấu trúc

| Thư mục | Công nghệ | Cổng mặc định |
|---|---|---|
| `server/` | NestJS 12 (ESM, TypeScript), MySQL | 4000 — mọi API nằm dưới `/api` |
| `client/` | Next.js 16 (App Router), React 19, Tailwind CSS 4 | 3000 |

## Chạy trên máy

Yêu cầu: Node.js 22 trở lên, MySQL 8.

```bash
# 1. Server
cd server
cp .env.example .env        # rồi điền giá trị
npm install
npm run start:dev           # http://localhost:4000/api/health

# 2. Client (terminal khác)
cd client
cp .env.example .env.local  # rồi điền giá trị
npm install
npm run dev                 # http://localhost:3000
```

## Kiểm thử

```bash
cd server && npm test && npm run test:e2e
cd client && npm run lint && npm run typecheck && npm test
```

## Triển khai

Hostinger VPS: Nginx đứng trước, chuyển `/api/*` vào NestJS (cổng 4000) và các request còn lại vào Next.js (cổng 3000); cả hai chạy bằng PM2. Server production đặt `HOST=127.0.0.1` để chỉ Nginx gọi được vào API.

## Biến môi trường

Xem `server/.env.example` và `client/.env.example`. Không commit file `.env` / `.env.local`.
