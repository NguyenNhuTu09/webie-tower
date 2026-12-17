import { NightFlag } from '@/components/public/night-flag';
import { PublicFooter, PublicHeader } from '@/components/public/public-header';

/** Khu công khai: landing, danh sách tòa nhà, chi tiết tòa, xem chỗ trống của phòng. */
export default function PublicLayout({ children }: LayoutProps<'/'>) {
  return (
    <div className="theme-night flex flex-1 flex-col">
      <NightFlag />
      <PublicHeader />
      <main className="flex flex-1 flex-col">{children}</main>
      <PublicFooter />
    </div>
  );
}
