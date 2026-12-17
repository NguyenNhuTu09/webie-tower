import type { Metadata } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { MockDashboard, MockHold, MockLayoutEditor, MockPriceEditor, MockTenants } from '@/components/public/mockups';
import { CONTAINER, ClosingCta, PageIntro, PhotoBand, PhotoPanel, SectionHeading } from '@/components/public/sections';
import { Reveal } from '@/components/reveal';
import { buttonClass } from '@/components/ui';
import { cn } from '@/lib/cn';
import { PHOTOS } from '@/lib/media';
import { HOLD_MINUTES } from '@/lib/site-content';

export const metadata: Metadata = {
  title: 'Cho quản lý tòa nhà',
  description:
    'Webie Tower cho chủ và quản lý tòa nhà: quản lý tầng, phòng, sơ đồ ghế, bảng giá, booking, khách thuê, hoàn tiền và doanh thu trên một hệ thống.',
  alternates: { canonical: '/for-managers' },
};

function Bento({ title, text, children, className }: { title: string; text: string; children: ReactNode; className?: string }) {
  return (
    <Reveal className={cn('flex flex-col overflow-hidden rounded-card bg-white shadow-card ring-1 ring-ink/[0.04]', className)}>
      <div className="p-6 pb-0">
        <h3 className="font-display text-xl font-semibold text-navy">{title}</h3>
        <p className="mt-2 max-w-md text-sm text-muted">{text}</p>
      </div>
      <div className="mt-6 flex flex-1 items-end justify-center bg-navy-50/60 px-6 pt-6">{children}</div>
    </Reveal>
  );
}

const ROLES = [
  {
    role: 'Quản trị viên',
    who: 'Chủ đầu tư, Webie',
    can: ['Tạo tòa nhà, gán quản lý cho từng tòa', 'Tạo và khóa tài khoản người dùng', 'Xem doanh thu và booking của mọi tòa'],
  },
  {
    role: 'Quản lý tòa',
    who: 'Người vận hành một tòa',
    can: ['Thêm tầng, phòng, vẽ sơ đồ ghế, đặt giá', 'Xem khách thuê và booking của tòa mình', 'Hủy booking đã trả và ghi nhận hoàn tiền'],
  },
  {
    role: 'Khách thuê',
    who: 'Người làm việc, nhóm, công ty',
    can: ['Xem chỗ trống, giữ chỗ, thanh toán', 'Xem hóa đơn, lịch sử thanh toán', 'Gia hạn, hủy khi còn đang giữ chỗ'],
  },
];

export default function ForManagersPage() {
  return (
    <>
      <PageIntro
        title="Vận hành tòa nhà cho thuê chỗ, không cần bảng tính"
        lead={
          <p>
            Webie Tower là phần mềm quản lý tòa nhà mà khách thuê đang dùng để đặt chỗ trên trang này. Bạn khai báo tầng, phòng, vẽ sơ đồ ghế và đặt giá; khách tự
            chọn, giữ chỗ và thanh toán. Bạn nhìn thấy ai đang ngồi đâu, đến ngày nào.
          </p>
        }
        actions={
          <>
            <Link href="/contact" className={buttonClass({ size: 'lg' })}>
              Trao đổi với Webie
            </Link>
            <a href="#tinh-nang" className={buttonClass({ size: 'lg', variant: 'outline' })}>
              Xem tính năng
            </a>
          </>
        }
        aside={
          <div className="rounded-card bg-navy-50/70 p-6 sm:p-10">
            <MockDashboard className="mx-auto w-full max-w-md" />
          </div>
        }
      />

      <section id="tinh-nang" className={cn(CONTAINER, 'scroll-mt-20 py-14 lg:py-20')}>
        <SectionHeading
          title="Mọi việc của một tòa cho thuê chỗ, trên một hệ thống"
          text="Mỗi thẻ dưới đây là một màn hình có thật trong khu quản lý của Webie Tower."
        />
        <div className="grid gap-5 lg:grid-cols-6">
          <Bento
            className="lg:col-span-4"
            title="Vẽ sơ đồ phòng bằng cách bấm vào lưới"
            text="Đặt số hàng, số cột, bấm để thêm ghế. Ghế hỏng thì chuyển sang bảo trì, khách sẽ thấy màu xám và không đặt được."
          >
            <MockLayoutEditor className="w-full max-w-xs rounded-b-none border-b-0" />
          </Bento>
          <Bento className="lg:col-span-2" title="Giá theo 4 kỳ" text="Mỗi ghế và mỗi phòng có giá ngày, tuần, tháng, năm. Bỏ trống kỳ nào là không bán kỳ đó.">
            <MockPriceEditor className="w-full max-w-xs rounded-b-none border-b-0" />
          </Bento>
          <Bento
            className="lg:col-span-2"
            title="Không còn đặt trùng chỗ"
            text={`Khách giữ chỗ ${HOLD_MINUTES} phút trong lúc thanh toán. Hết giờ chưa trả, ghế tự nhả cho người khác.`}
          >
            <MockHold className="w-full max-w-[16rem] rounded-b-none border-b-0" />
          </Bento>
          <Bento
            className="lg:col-span-4"
            title="Biết ai đang ngồi đâu, đến ngày nào"
            text="Danh sách khách thuê theo tòa, số booking đang thuê và đang giữ chỗ của từng người, tìm nhanh theo tên. Bảng điều khiển báo trước các booking sắp hết hạn."
          >
            <MockTenants className="w-full max-w-lg rounded-b-none border-b-0" />
          </Bento>
        </div>
      </section>

      <section className="border-y border-line bg-white">
        <div className={cn(CONTAINER, 'grid grid-cols-1 gap-10 py-14 lg:grid-cols-2 lg:items-center lg:gap-16 lg:py-20')}>
          <Reveal>
            <PhotoPanel photo={PHOTOS.teamMeeting} priority={false} />
          </Reveal>
          <Reveal delay={120} className="space-y-5">
            <h2 className="text-2xl font-semibold text-balance text-navy sm:text-3xl">Tiền vào được đối chiếu với từng booking</h2>
            <p className="text-muted">
              Mỗi booking giữ nguyên đơn giá lúc khách đặt, từng lần thanh toán và hoàn tiền. Không còn cảnh đối chiếu chuyển khoản với danh sách người ngồi.
            </p>
            <ul className="space-y-3">
              {[
                'Thanh toán trực tuyến, booking tự chuyển sang Đang thuê khi tiền về',
                'Hóa đơn in được cho cả khách và quản lý',
                'Hủy booking đã trả, ghi số tiền hoàn và ngày hoàn',
                'Bảng điều khiển doanh thu theo tháng, tỉ lệ lấp đầy và booking sắp hết hạn',
              ].map((t) => (
                <li key={t} className="flex gap-3 text-ink">
                  <span aria-hidden="true" className="mt-2 size-1.5 shrink-0 rotate-45 bg-amber" />
                  {t}
                </li>
              ))}
            </ul>
          </Reveal>
        </div>
      </section>

      <section className={cn(CONTAINER, 'pt-14 lg:pt-20')}>
        <SectionHeading title="Một tòa, nhiều cách cho thuê" text="Ghế theo ngày, phòng họp theo giờ, văn phòng theo tháng: khai báo một lần, khách tự đặt đúng loại chỗ họ cần." />
        <PhotoBand
          items={[
            { photo: PHOTOS.hotDeskRows, title: 'Lấp đầy từng ghế', text: 'Bán ghế lẻ theo ngày hoặc tháng, sơ đồ cho biết ghế nào còn trống.' },
            { photo: PHOTOS.meetingRoom, title: 'Cho thuê phòng họp theo giờ', text: 'Khung giờ mở cửa và giá theo giờ đặt riêng cho từng phòng.' },
            { photo: PHOTOS.lobbyReception, title: 'Lễ tân thấy ngay ai sắp đến', text: 'Danh sách khách thuê và booking của tòa, cập nhật khi khách thanh toán.' },
          ]}
        />
      </section>

      <section className={cn(CONTAINER, 'py-14 lg:py-20')}>
        <SectionHeading title="Ba vai trò, mỗi người thấy đúng phần việc của mình" text="Quản lý chỉ thấy tòa được giao. Khách thuê chỉ thấy booking của mình." />
        <div className="grid gap-4 md:grid-cols-3">
          {ROLES.map((r, i) => (
            <Reveal key={r.role} delay={i * 80} className="rounded-card bg-white shadow-card ring-1 ring-ink/[0.04] p-6">
              <h3 className="font-display text-xl font-semibold text-navy">{r.role}</h3>
              <p className="text-sm text-muted">{r.who}</p>
              <ul className="mt-5 space-y-2 border-t border-line pt-5 text-sm">
                {r.can.map((c) => (
                  <li key={c} className="flex gap-2.5">
                    <span aria-hidden="true" className="text-teal">
                      ✓
                    </span>
                    {c}
                  </li>
                ))}
              </ul>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="border-t border-line bg-white">
        <div className={cn(CONTAINER, 'py-14 lg:py-20')}>
          <SectionHeading title="Bắt đầu với tòa nhà của bạn" />
          <ol className="grid gap-6 md:grid-cols-3">
            {[
              ['Gửi thông tin tòa', 'Số tầng, số phòng, sức chứa từng phòng và giá bạn đang cho thuê.'],
              ['Webie khai báo và vẽ sơ đồ', 'Tạo tòa, tầng, phòng, ghế và bảng giá; tạo tài khoản quản lý cho bạn.'],
              ['Mở cho khách đặt', 'Tòa hiện trên Webie Tower, khách tự chọn chỗ và thanh toán.'],
            ].map(([t, d], i) => (
              <Reveal as="li" key={t} delay={i * 80} className="flex gap-4">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-tile bg-amber tabular-nums text-sm font-semibold text-ink">{i + 1}</span>
                <div>
                  <p className="font-display text-lg font-semibold text-navy">{t}</p>
                  <p className="mt-1 text-sm text-muted">{d}</p>
                </div>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      <ClosingCta
        title="Muốn xem Webie Tower chạy với tòa của bạn?"
        text="Gọi hoặc gửi yêu cầu, Webie hẹn buổi giới thiệu trên dữ liệu thật của tòa nhà."
        primary={{ href: '/contact', label: 'Gửi yêu cầu' }}
        secondary={{ href: '/buildings', label: 'Xem như khách thuê' }}
        links={[
          { href: '/about', title: 'Về Webie Tower', text: 'Sản phẩm thứ ba trong hệ sinh thái Webie, sau website và quản lý sự kiện.', cta: 'Giới thiệu' },
          { href: '/how-it-works', title: 'Khách thuê đặt chỗ ra sao', text: 'Bốn bước từ chọn ghế tới hóa đơn và gia hạn.', cta: 'Cách đặt chỗ' },
        ]}
      />
    </>
  );
}
