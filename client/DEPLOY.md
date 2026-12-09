# Deploy frontend lên Hostinger

Frontend chạy như backend: một **Node.js Web App** trên Hostinger, dùng preset Next.js (`next build` rồi `next start`). Backend phải chạy trước, vì lúc build Next.js gọi API để dựng sitemap.

## 1. Chuẩn bị file zip

Chạy ở thư mục gốc repo (Windows PowerShell hoặc Git Bash đều được):

```bash
git archive --format=zip -o webie-client.zip HEAD:client
```

File zip chỉ chứa mã đã commit trong `client/`, không có `node_modules`, `.next` hay `.env.local`.

## 2. Tạo Web App

Trong hPanel: **Websites → Add website → Node.js Apps → Upload files**, chọn `webie-client.zip`.

| Mục | Giá trị |
|---|---|
| Framework preset | Next.js |
| Node version | 22.x (Next.js 16 cần Node 20.9 trở lên) |
| Root directory | `/` (zip đã là nội dung của `client/`) |
| Build command | `npm run build` |
| Output / start | `npm start` (mặc định của preset) |

## 3. Biến môi trường

Khai báo trong mục **Environment variables** của app **trước khi build**. Biến `NEXT_PUBLIC_` được gắn cứng vào bundle lúc build: đổi giá trị thì phải build lại (Redeploy).

| Biến | Ví dụ | Ghi chú |
|---|---|---|
| `NEXT_PUBLIC_API_URL` | `https://api.your-domain.com/api` | Địa chỉ backend, gồm `/api`, không có `/` ở cuối |
| `NEXT_PUBLIC_SITE_URL` | `https://your-domain.com` | Domain của chính frontend, dùng cho sitemap, robots, link chia sẻ |
| `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME` | *(không tạo)* | Chỉ tạo khi đổi sang cloud Cloudinary khác. Nếu bảng điều khiển bắt nhập giá trị, nhập `dozs7ggs4` |

## 4. Sửa backend cho khớp domain

Trong env của app backend:

- `CLIENT_URL=https://your-domain.com`: mở CORS cho frontend và là nơi cổng thanh toán trả khách về (`/payment/result`).
- Redeploy backend sau khi đổi.

## 5. Kiểm tra sau khi deploy

1. Mở `https://your-domain.com`: không có dải đỏ "Không kết nối được máy chủ" ở đầu trang. Nếu có, `NEXT_PUBLIC_API_URL` sai hoặc backend chưa mở CORS cho domain này.
2. Đăng nhập Admin, vào **Tổng quan**: thấy số liệu và biểu đồ.
3. `https://your-domain.com/robots.txt` và `/sitemap.xml` liệt kê đúng domain.
4. Đặt thử một ghế bằng tài khoản khách và thanh toán qua cổng giả lập: trang kết quả quay về đúng domain frontend.

## Cập nhật phiên bản mới

Commit, tạo lại zip như bước 1, rồi trong hPanel chọn app → **Deployments → Upload** (hoặc **Redeploy** nếu chỉ đổi biến môi trường).

## Lỗi thường gặp

**`Node.js worker processes could not connect to Turbopack` / `connect ECONNREFUSED 127.0.0.1`** khi build `app/globals.css`: máy build của Hostinger chặn kết nối TCP nội bộ mà Turbopack dùng để nói chuyện với tiến trình con chạy loader Tailwind. `next.config.ts` đã đặt `experimental.turbopackPluginRuntimeStrategy: 'workerThreads'` để chạy loader trong cùng tiến trình. Nếu vẫn gặp lỗi này, kiểm tra zip có được tạo từ commit mới nhất không và Node version là 22.

**Ảnh không hiện** (khung ảnh trống): mở `https://your-domain.com/index.rsc` hoặc xem mã nguồn trang, tìm `res.cloudinary.com/<tên>/`. Nếu `<tên>` không phải `dozs7ggs4`, biến `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME` đang sai: xóa biến đó (hoặc đặt `dozs7ggs4`) rồi build lại.
