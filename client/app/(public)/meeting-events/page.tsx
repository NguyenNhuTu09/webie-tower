import type { Metadata } from 'next';
import Link from 'next/link';
import { FloorLink, MeetingTable, TowerPhoto, contactHref } from '@/components/public/price-tables';
import { CONTAINER, ClosingCta, PageIntro, SectionHeading, StatRow } from '@/components/public/sections';
import { Reveal } from '@/components/reveal';
import { buttonClass } from '@/components/ui';
import { cn } from '@/lib/cn';
import { formatVnd } from '@/lib/format';
import { MEETINGS, VAT_NOTE } from '@/lib/price-list';

export const metadata: Metadata = {
  title: 'Phòng họp & Sự kiện',
  description: 'Phòng họp 4–10 người từ 150.000 đồng/giờ và hội trường 40 chỗ tại Webie Tower. Đặt theo giờ, giá buổi giảm 15%, giá ngày giảm 25%.',
  alternates: { canonical: '/meeting-events' },
};

const hall = MEETINGS.find((m) => m.capacity === 40)!;

export default function MeetingEventsPage() {
  return (
    <>
      <PageIntro
        title="Phòng họp theo giờ, hội trường 40 chỗ theo buổi"
        lead={
          <p>
            Tầng 7 có ba phòng họp 4, 6 và 10 người. Mở vách di động là thành một hội trường 40 chỗ cho workshop, ra mắt sản phẩm, đào tạo. Ở sảnh tầng 1 còn hai box họp 2
            người cho cuộc gọi riêng.
          </p>
        }
        actions={
          <>
            <FloorLink floor={7} className={buttonClass({ size: 'lg' })}>
              Đặt phòng họp tầng 7
            </FloorLink>
            <Link href={contactHref('Phòng họp & sự kiện', 'Tôi cần báo giá tổ chức sự kiện ở hội trường.')} className={buttonClass({ size: 'lg', variant: 'outline' })}>
              Báo giá sự kiện
            </Link>
          </>
        }
        aside={<TowerPhoto file="07_phong_hop" caption="Phòng họp Lớn, 10 chỗ" />}
      />

      <section className={cn(CONTAINER, 'py-12 lg:py-16')}>
        <StatRow
          items={[
            { value: '5', label: 'phòng: 2 box họp, 3 phòng họp' },
            { value: '40', label: 'chỗ khi gộp thành hội trường' },
            { value: '−15%', label: 'đặt một buổi 4 giờ' },
            { value: '−25%', label: 'đặt cả ngày 8 giờ' },
          ]}
        />
      </section>

      <section className={cn(CONTAINER, 'pb-14 lg:pb-20')}>
        <SectionHeading title="Giá phòng họp và hội trường" text={`Đặt trên web theo khung giờ liền nhau, giá buổi và giá ngày được tính tự động. ${VAT_NOTE}`} />
        <MeetingTable />
      </section>

      <section className="border-y border-line bg-white">
        <div className={cn(CONTAINER, 'grid grid-cols-1 gap-10 py-14 lg:grid-cols-2 lg:items-center lg:gap-16 lg:py-20')}>
          <TowerPhoto file="08_hoi_nghi_toan_san" caption="Hội trường gộp cả tầng 7, 40 chỗ" />
          <Reveal className="space-y-4">
            <h2 className="text-2xl font-semibold text-navy sm:text-3xl">Hội trường cho sự kiện 20–40 khách</h2>
            <ul className="space-y-2 text-muted">
              <li>
                {formatVnd(hall.hour)}/giờ, tối thiểu 2 giờ. Một buổi 4 giờ {formatVnd(hall.session!)}, cả ngày 8 giờ {formatVnd(hall.day!)}.
              </li>
              <li>Tea break thêm 60.000 ₫ mỗi khách.</li>
              <li>Sau 18:00 và Chủ nhật cộng 20%.</li>
              <li>Khi hội trường đã được đặt, ba phòng họp tầng 7 không nhận khách trong khung giờ đó.</li>
            </ul>
            <div className="flex flex-wrap gap-3 pt-2">
              <FloorLink floor={7} className={buttonClass({})}>
                Xem lịch hội trường
              </FloorLink>
              <Link href={contactHref('Phòng họp & sự kiện', 'Tôi cần báo giá tổ chức sự kiện ở hội trường.')} className={buttonClass({ variant: 'outline' })}>
                Báo giá trọn gói
              </Link>
            </div>
          </Reveal>
        </div>
      </section>

      <section className={cn(CONTAINER, 'grid grid-cols-1 gap-10 py-14 lg:grid-cols-2 lg:items-center lg:gap-16 lg:py-20')}>
        <Reveal className="space-y-4 lg:order-2">
          <h2 className="text-2xl font-semibold text-navy sm:text-3xl">Box họp 2 người ở sảnh</h2>
          <p className="text-muted">Cho cuộc gọi video, phỏng vấn hay một buổi trao đổi ngắn. {formatVnd(80_000)} mỗi giờ, đặt ngay trên sơ đồ tầng 1.</p>
          <FloorLink floor={1} className="inline-block text-sm font-semibold text-teal hover:underline">
            Đặt box họp →
          </FloorLink>
        </Reveal>
        <TowerPhoto file="02_sanh_box_hop_may_in" caption="Box họp và góc máy in ở sảnh" className="lg:order-1" />
      </section>

      <ClosingCta
        title="Đặt phòng trong vài phút"
        text="Chọn phòng, chọn khung giờ còn trống, thanh toán và nhận hóa đơn. Huỷ miễn phí trước 24 giờ."
        primary={{ href: '/register', label: 'Tạo tài khoản' }}
        secondary={{ href: '/pricing', label: 'Xem cả bảng giá' }}
        links={[
          { href: '/coworking', title: 'Thành viên tháng', text: 'Hot desk tháng có sẵn 2 giờ phòng họp và giảm 20% khi đặt thêm.', cta: 'Coworking' },
          { href: '/rooftop', title: 'Tiếp khách sau buổi họp', text: 'Rooftop Cafe trên sân thượng mở 7:00–23:00.', cta: 'Rooftop' },
        ]}
      />
    </>
  );
}
