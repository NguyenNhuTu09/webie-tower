import { PublicFooter, PublicHeader } from '@/components/public/public-header';

/**
 * Khu công khai: landing, danh sách tòa nhà, chi tiết tòa, xem chỗ trống của phòng.
 * Nền sáng cho phần nội dung; header, footer, phần mở đầu trang, trang đặt chỗ theo tầng và khối kêu gọi cuối trang
 * tự bật giao diện tối (.theme-night) để trang xen kẽ tối / sáng.
 */
export default function PublicLayout({ children }: LayoutProps<'/'>) {
  return (
    <div className="flex flex-1 flex-col">
      <PublicHeader />
      <main className="flex flex-1 flex-col">{children}</main>
      <PublicFooter />
    </div>
  );
}
