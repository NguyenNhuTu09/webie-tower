# Webie Tower — Client

Next.js 16 (App Router), React 19, Tailwind CSS 4. Gọi API của `server/` qua `lib/api`.

## Chạy

```bash
cp .env.example .env.local   # NEXT_PUBLIC_API_URL trỏ tới backend, vd. http://localhost:4000/api
npm install
npm run dev                  # http://localhost:3000
```

Backend phải cho phép domain của client trong `CLIENT_URL` (CORS). Nếu không gọi được `GET /api/health`,
trang hiện dải cảnh báo màu vàng ở trên cùng.

## Lệnh

| Lệnh | Việc |
|---|---|
| `npm run dev` / `build` / `start` | Chạy dev, build, chạy bản build |
| `npm run lint` | ESLint |
| `npm run typecheck` | Sinh kiểu route của Next rồi chạy `tsc` |
| `npm test` | Vitest (`*.test.ts`) |
| `/dev/ui` | (chỉ khi `npm run dev`) Trang duyệt màu, chữ và component |
| `npm run gen:api` | Sinh `lib/api/schema.d.ts` từ Swagger của backend đang chạy (mặc định `http://localhost:4000/api/docs-json`, đổi bằng `API_DOCS_URL`) |

## Gọi API

```ts
import { api, ApiError, type User } from '@/lib/api';

const me = await api<User>('/auth/me');                       // tự gắn token
await api('/bookings', { method: 'POST', body: { ... } });    // body JSON
await api('/bookings', { query: { page: 2, status: 'ACTIVE' } });
```

- Lỗi luôn là `ApiError` với `status`, `errorCode` (mã cố định của backend, vd. `SEAT_ALREADY_BOOKED`),
  `message` (câu tiếng Việt để hiện) và `details` (từng dòng lỗi validate). Không tới được server: `errorCode = NETWORK_ERROR`.
- Token: cặp access / refresh token lưu trong `localStorage` (dùng chung giữa các tab). Access token sắp hết hạn
  hoặc bị 401 thì tự refresh một lần rồi gửi lại; refresh token hết hạn thì phiên bị xóa.
- Kiểu body / query gửi lên lấy từ Swagger: `RequestBody<'/auth/login', 'post'>`, `QueryParams<'/bookings', 'get'>`.
  Swagger chưa mô tả response nên kiểu response viết tay trong `lib/api/types.ts`.
- Dữ liệu trong component dùng TanStack Query (`app/providers.tsx`); lỗi 4xx không tự thử lại.

## Design system

Theo moodboard: token màu và font trong `app/globals.css` (`bg-navy`, `text-ink`, `bg-amber`, `bg-amber-deep`,
`text-teal`, `bg-warm-white`; tiêu đề `font-display` = Space Grotesk, nội dung Be Vietnam Pro). Quy tắc: chữ trên nền amber
luôn là `text-ink`, không gradient tím xanh.

- Component nền: `@/components/ui` (Button, Field + Input / Select / DateInput / Textarea, Card, StatCard, Dialog, Tabs,
  Table + Pagination, StatusBadge, PriceTag, Skeleton, EmptyState, ErrorState, PageHeader, `useToast`).
- Khung khu tài khoản / quản lý: `@/components/layout/app-shell` (sidebar navy, ngăn kéo trên điện thoại).
- Trạng thái hiển thị (màu + nhãn) chỉ khai báo ở `lib/status.ts`: Trống = teal, Giữ chỗ = amber, Đã đặt = navy.
- Định dạng tiền, ngày theo giờ Việt Nam: `lib/format.ts`.

## Đăng nhập và phân quyền

- `components/auth/auth-provider.tsx`: `useAuth()` trả `status` (`loading` / `authenticated` / `anonymous` / `error`), `user`,
  `login`, `register`, `logout`, `setUser`. Đăng nhập / đăng xuất ở tab này thì tab khác cũng cập nhật.
- Khu cần đăng nhập nằm trong nhóm route `app/(app)`: `/account` (mọi vai trò), `/my/*` (chỉ User), `/admin/*` (Admin, Manager).
  Chưa đăng nhập thì chuyển tới `/login?next=<trang đang mở>`; sai vai trò thì báo không có quyền.
  Đây chỉ là lớp giao diện, quyền thật do backend kiểm tra.
- Sau đăng nhập: User về `/my/bookings`, Admin / Manager về `/admin`.
- Đổi mật khẩu: backend thu hồi mọi phiên nên frontend tự đăng nhập lại bằng mật khẩu mới.

## Trang công khai

Nhóm route `app/(public)` (header + footer chung): `/` landing, `/buildings` (tìm theo `?q=`), `/buildings/[id]` (tab tầng `?floor=`),
`/rooms/[id]` (kỳ thuê và ghế chọn giữ trên URL: `?start=YYYY-MM-DD&unit=DAY|WEEK|MONTH|YEAR&count=&seat=` hoặc `&mode=room`).
Sơ đồ ghế: `components/booking/seat-map.tsx`; màu ô lấy từ `seatSlotState` trong `lib/status.ts` theo trường `occupancy`
(`FREE` / `HELD` / `BOOKED`) của `GET /rooms/:id/availability`.

## Đặt chỗ (bước 5)

- Trang `/rooms/[id]`: khi đăng nhập vai trò khách thuê, panel bên phải gọi `POST /bookings/quote` để lấy giá chính thức, nút **Giữ chỗ · <tổng tiền>** tạo booking HOLD (`POST /bookings`) rồi chuyển tới `/my/bookings/<id>`. Lỗi 409 (chỗ vừa bị giữ, quá 3 chỗ đang giữ) hiện toast và tải lại sơ đồ.
- `/my/bookings`: tab Tất cả / Chờ thanh toán / Đang thuê / Sắp hết hạn / Đã qua (`?filter=&page=`), bảng trên desktop và thẻ trên mobile, đếm ngược thời gian giữ chỗ.
- `/my/bookings/[id]`: chi tiết, đếm ngược, nút **Hủy giữ chỗ** (`POST /bookings/:id/cancel`, lý do tuỳ chọn). Giữ chỗ quá hạn hiện "Hết hạn giữ chỗ" kèm link đặt lại.
- Logic trạng thái nằm trong `lib/booking.ts` (có test). Layout `app/(app)` bọc Suspense vì RequireAuth đọc URL, cần cho route động.

## Thanh toán, hóa đơn, gia hạn (bước 6)

- Nút **Thanh toán** ở `/my/bookings/[id]` gọi `POST /bookings/:id/payments` rồi chuyển sang `checkoutUrl` (cổng MOCK của backend).
- `/payment/result?orderCode=&result=&bookingId=`: kết quả trên URL chỉ để hiển thị; trang hỏi lại `GET /bookings/:id` mỗi 2 giây (tối đa 30 giây) tới khi booking ACTIVE, rồi hiện link hóa đơn. Thất bại mà chỗ còn giữ thì có nút **Thanh toán lại**.
- Lịch sử thanh toán (`GET /bookings/:id/payments`) ở trang chi tiết booking, có link hóa đơn.
- `/invoices/[id]`: hóa đơn in được (`window.print()`, sidebar và header ẩn khi in). Dùng chung cho khách và nhân viên.
- `/my/invoices`: tab **Hóa đơn** của khách (`GET /invoices/me`). Hóa đơn có ngay khi giữ chỗ:
  - `DRAFT` (bản nháp): sửa người mua, công ty, mã số thuế, địa chỉ, email, ghi chú (`PUT /invoices/:id/billing`); chốt bằng `POST /invoices/:id/finalize`, hệ thống gửi email.
  - `UNPAID` (chưa thanh toán): khóa thông tin; `POST /invoices/:id/reopen` đưa về bản nháp. Bấm thanh toán từ bản nháp cũng tự chốt.
  - `PAID` (đã thanh toán): chỉ xem và in. `VOID`: hủy hoặc hết giữ chỗ khi chưa trả.
  - Số tiền luôn lấy từ booking, khách không sửa được.
- Hộp **Gia hạn** cho booking đang thuê: chọn kỳ, báo giá đoạn nối tiếp bằng `POST /bookings/quote`, tạo booking giữ chỗ mới bằng `POST /bookings/:id/renew`.

## Quản lý tòa nhà và tầng (bước 7)

- `/admin/buildings`: danh sách `GET /buildings?managedOnly=true` (Admin thấy mọi tòa, Manager chỉ tòa mình quản lý), lọc trạng thái, tìm theo tên / địa chỉ (`?q=&status=&page=`). Admin có nút **Thêm tòa nhà** (`POST /buildings`, gán Manager luôn).
- `/admin/buildings/[id]`: sửa thông tin (`PATCH /buildings/:id`, chỉ gửi ô đã đổi; Manager không đổi được trạng thái), gán / bỏ gán Manager (`PUT /buildings/:id/manager`, Admin), thêm / sửa / xóa tầng (`/buildings/:id/floors`, `/floors/:id`), xóa tòa chưa có tầng (Admin). Manager mở tòa không thuộc mình chỉ xem được.
- API ở `lib/api/admin.ts`, schema form ở `lib/admin/schemas.ts` (có test).

## Quản lý phòng, giá và sơ đồ ghế (bước 8)

- `/admin/buildings/[id]`: thẻ **Phòng** liệt kê phòng của tầng đang chọn (`?floor=`, `GET /floors/:id/rooms`), nút **Thêm phòng** (`POST /floors/:floorId/rooms`, tên + kích thước lưới) rồi chuyển sang trang phòng.
- `/admin/rooms/[id]`:
  - Thông tin phòng, trạng thái, cho thuê nguyên phòng + giá phòng (`PATCH /rooms/:id`, chỉ gửi mức giá đã đổi).
  - Trình vẽ sơ đồ: bấm ô trống thêm ghế (mã tự tăng theo kiểu đang dùng), bấm ghế để sửa mã / trạng thái / giá, dời, xóa; đổi kích thước lưới; lấp đầy ô trống; giá cho ghế mới. Bản nháp lưu một lần bằng `PUT /rooms/:id/layout`. Sửa một ghế khi sơ đồ chưa có thay đổi khác thì lưu ngay bằng `PATCH /seats/:id`.
  - Xóa phòng chưa từng có booking (`DELETE /rooms/:id`).
- Logic bản nháp ở `lib/admin/layout.ts` (có test).

## Booking, khách thuê, người dùng (bước 9)

- `/admin/bookings`: `GET /bookings` (Admin mọi tòa, Manager tòa của mình). Lọc theo trạng thái, tòa, khoảng ngày, tìm khách; `?roomId=` và `?userId=` đến từ link ở trang khác và hiện thành nhãn bỏ lọc được. Bộ lọc nằm trên URL.
- `/admin/bookings/[id]`: chi tiết kèm khách thuê, **Hủy booking** (nhân viên hủy được cả booking đã thanh toán), lịch sử thanh toán có nút **Đánh dấu đã hoàn tiền** cho lần cần hoàn (`POST /payments/:id/mark-refunded`, ghi chú tuỳ chọn), link hóa đơn.
- `/admin/invoices`: tab **Hóa đơn**, `GET /invoices` (Admin mọi tòa, Manager tòa của mình), chỉ gồm hóa đơn đã thu tiền. Lọc theo tình trạng tiền (đã thu / cần hoàn / đã hoàn), tòa, ngày lập, tìm theo số hóa đơn hoặc khách; ba ô tổng tiền tính trên mọi hóa đơn khớp bộ lọc. Bấm một dòng mở `/invoices/[id]`.
- `/admin/buildings/[id]`: thẻ **Khách đang thuê** (`GET /buildings/:id/tenants`), tìm theo tên / email / số điện thoại.
- `/admin/users` (chỉ Admin): lọc vai trò / trạng thái, tìm, **Tạo tài khoản** (`POST /users`, mặc định Manager).
- `/admin/users/[id]`: sửa họ tên / số điện thoại, đổi vai trò, khóa / mở khóa (`PATCH /users/:id`), 20 booking gần nhất, tòa đang quản lý (với Manager). Không tự đổi vai trò hay tự khóa chính mình.
- Schema form và helper ở `lib/admin/users.ts` (có test).

## Dashboard và hoàn thiện (bước 10)

- `/admin` (Admin, Manager): chọn tòa và kỳ (tháng này, tháng trước, 30 ngày, năm nay; lưu trên URL `?range=&buildingId=&days=`).
  - Thẻ số liệu từ `GET /dashboard/summary`: đã thu và đã hoàn, ghế đang có người và tỷ lệ lấp đầy, khách đang thuê, số khoản cần hoàn tiền.
  - Biểu đồ cột doanh thu (Recharts) từ `GET /dashboard/revenue`, theo ngày hoặc theo tháng (năm nay); di chuột xem số, có nút xem dạng bảng.
  - Booking tạo trong kỳ theo trạng thái, bấm để mở danh sách đã lọc.
  - Booking sắp hết hạn trong 7 / 14 / 30 ngày (`GET /dashboard/expiring`), kèm đã gia hạn hay đã nhắc qua email.
- SEO trang công khai: tiêu đề và mô tả riêng cho từng tòa và phòng (`generateMetadata`, đọc API phía server qua `lib/seo.ts`, cache vài phút), Open Graph, `robots.txt`, `sitemap.xml`; khu cần đăng nhập gắn `noindex`. Cần biến `NEXT_PUBLIC_SITE_URL`.
- Hướng dẫn deploy lên Hostinger: [DEPLOY.md](./DEPLOY.md).
