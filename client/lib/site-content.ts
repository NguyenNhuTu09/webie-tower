import { MAX_PERIOD_COUNT } from './period';

/**
 * Nội dung chữ dùng chung cho các trang công khai (menu, footer, hỏi đáp, quy định đặt chỗ).
 * Mọi con số ở đây phải khớp backend: đổi luật ở server thì sửa ở đây.
 */

/** Thời gian giữ chỗ mặc định của backend (BOOKING_HOLD_MINUTES). */
export const HOLD_MINUTES = 10;

/** Số booking chưa thanh toán tối đa của một tài khoản cùng lúc (TOO_MANY_HOLDS). */
export const MAX_HOLDS = 3;

/** Menu chính trên header (desktop và điện thoại), theo nhóm dịch vụ của tòa. */
export const SITE_NAV = [
  { href: '/offices', label: 'Văn phòng' },
  { href: '/coworking', label: 'Coworking' },
  { href: '/meeting-events', label: 'Phòng họp & Sự kiện' },
  { href: '/virtual-office', label: 'Văn phòng ảo' },
  { href: '/rooftop', label: 'Rooftop' },
  { href: '/pricing', label: 'Bảng giá' },
  { href: '/contact', label: 'Liên hệ' },
];

/** Các cột link ở footer. */
export const FOOTER_NAV = [
  {
    title: 'Không gian',
    links: [
      { href: '/offices', label: 'Văn phòng' },
      { href: '/coworking', label: 'Coworking' },
      { href: '/meeting-events', label: 'Phòng họp & Sự kiện' },
      { href: '/virtual-office', label: 'Văn phòng ảo' },
      { href: '/rooftop', label: 'Rooftop' },
      { href: '/pricing', label: 'Bảng giá' },
    ],
  },
  {
    title: 'Webie Tower',
    links: [
      { href: '/buildings', label: 'Sơ đồ và chỗ trống' },
      { href: '/how-it-works', label: 'Cách đặt chỗ' },
      { href: '/faq', label: 'Hỏi đáp' },
      { href: '/about', label: 'Giới thiệu' },
      { href: '/for-managers', label: 'Cho quản lý tòa nhà' },
      { href: '/contact', label: 'Liên hệ' },
    ],
  },
];

/** Bốn bước của một booking, đúng thứ tự trạng thái trong hệ thống. */
export const JOURNEY = [
  {
    title: 'Chọn ghế trên sơ đồ',
    text: 'Chọn ngày bắt đầu và số kỳ, giá tạm tính hiện ngay khi bạn bấm vào một ghế.',
  },
  {
    title: `Giữ chỗ ${HOLD_MINUTES} phút`,
    text: `Ghế chuyển sang màu vàng với người khác. Mỗi tài khoản giữ tối đa ${MAX_HOLDS} chỗ cùng lúc.`,
  },
  {
    title: 'Thanh toán',
    text: `Trả xong, booking chuyển sang Đang thuê. Quá ${HOLD_MINUTES} phút chưa trả thì chỗ tự nhả cho người khác.`,
  },
  {
    title: 'Hóa đơn và gia hạn',
    text: 'Hóa đơn in được trong tài khoản. Gia hạn nối tiếp ngay sau ngày kết thúc, giữ đúng ghế cũ.',
  },
];

export type FaqItem = { q: string; a: string };
export type FaqGroup = { id: string; title: string; items: FaqItem[] };

export const FAQ_GROUPS: FaqGroup[] = [
  {
    id: 'chon-cho',
    title: 'Chọn chỗ',
    items: [
      {
        q: 'Thuê một ghế khác gì thuê nguyên phòng?',
        a: 'Thuê ghế là bạn có một chỗ cố định trong phòng, các ghế còn lại có người khác thuê. Thuê nguyên phòng là cả phòng chỉ dành cho nhóm của bạn, chỉ áp dụng với phòng có ghi "Thuê nguyên phòng".',
      },
      {
        q: 'Làm sao biết chỗ còn trống hay không?',
        a: 'Sơ đồ mỗi phòng cho thấy từng ghế trống, đang có người giữ hoặc đã thuê trong đúng kỳ bạn chọn. Không cần gọi điện hỏi.',
      },
      {
        q: 'Xem chỗ trống có cần tài khoản không?',
        a: 'Không. Ai cũng xem được tòa nhà, sơ đồ ghế và giá. Chỉ khi giữ chỗ và thanh toán mới cần đăng nhập.',
      },
      {
        q: 'Ghế xám trên sơ đồ là gì?',
        a: 'Ghế đang bảo trì hoặc tạm ngừng sử dụng. Quản lý tòa nhà mở lại thì ghế chuyển về màu xanh và đặt được như thường.',
      },
      {
        q: 'Một ghế trống hôm nay có chắc còn trống cả tháng không?',
        a: 'Sơ đồ tính theo cả kỳ bạn chọn, không chỉ hôm nay. Ghế hiện màu xanh nghĩa là trống từ ngày bắt đầu đến hết ngày kết thúc của kỳ đó.',
      },
    ],
  },
  {
    id: 'thoi-gian',
    title: 'Thời gian thuê',
    items: [
      {
        q: 'Ngày thuê tính từ lúc nào?',
        a: 'Từ 00:00 ngày bắt đầu theo giờ Việt Nam. Thuê theo tháng hoặc năm thì tính theo lịch, ví dụ bắt đầu 15/1 thuê 1 tháng là đến hết 14/2.',
      },
      {
        q: 'Thuê ngắn nhất và dài nhất bao lâu?',
        a: `Ngắn nhất 1 ngày. Mỗi lần đặt tối đa ${MAX_PERIOD_COUNT.DAY} ngày, ${MAX_PERIOD_COUNT.WEEK} tuần, ${MAX_PERIOD_COUNT.MONTH} tháng hoặc ${MAX_PERIOD_COUNT.YEAR} năm. Muốn ở lâu hơn thì gia hạn khi sắp hết kỳ.`,
      },
      {
        q: 'Gia hạn có giữ đúng ghế cũ không?',
        a: 'Có. Gia hạn tạo một booking mới nối tiếp ngay sau ngày kết thúc, cùng ghế hoặc cùng phòng. Nếu đã có người đặt chỗ đó cho kỳ tiếp theo thì hệ thống báo để bạn chọn chỗ khác.',
      },
      {
        q: 'Đặt trước cho tháng sau được không?',
        a: 'Được. Chọn ngày bắt đầu ở tương lai, sơ đồ sẽ cho thấy ghế nào trống trong kỳ đó.',
      },
    ],
  },
  {
    id: 'giu-cho',
    title: 'Giữ chỗ và thanh toán',
    items: [
      {
        q: 'Giữ chỗ là gì?',
        a: `Khi bạn bấm giữ chỗ, ghế được khóa cho riêng bạn trong ${HOLD_MINUTES} phút để thanh toán. Người khác thấy ghế màu vàng và không đặt được.`,
      },
      {
        q: 'Đang giữ chỗ mà đổi ý thì sao?',
        a: `Bạn tự hủy được trong mục Booking của tôi khi chưa thanh toán. Không hủy thì sau ${HOLD_MINUTES} phút chỗ cũng tự nhả.`,
      },
      {
        q: 'Giữ được bao nhiêu chỗ cùng lúc?',
        a: `Mỗi tài khoản giữ tối đa ${MAX_HOLDS} booking chưa thanh toán. Thanh toán hoặc hủy bớt một booking thì giữ thêm được.`,
      },
      {
        q: 'Giá lúc giữ chỗ có đổi khi thanh toán không?',
        a: 'Không. Giá được chốt ngay lúc giữ chỗ và ghi lên booking. Quản lý đổi bảng giá sau đó cũng không ảnh hưởng tới booking của bạn.',
      },
      {
        q: 'Thanh toán bằng gì?',
        a: 'Bạn thanh toán qua cổng thanh toán trực tuyến mở ra từ trang giữ chỗ. Trả xong hệ thống tự chuyển booking sang Đang thuê, không cần gửi biên lai.',
      },
    ],
  },
  {
    id: 'huy-hoan',
    title: 'Hủy và hoàn tiền',
    items: [
      {
        q: 'Đã thanh toán rồi có hủy được không?',
        a: 'Booking đã thanh toán cần quản lý tòa nhà hủy giúp. Khi đó khoản hoàn tiền được ghi lại trên booking để bạn theo dõi.',
      },
      {
        q: 'Làm sao biết đã được hoàn tiền?',
        a: 'Lịch sử thanh toán trong trang chi tiết booking ghi rõ khoản nào đã hoàn, vào ngày nào.',
      },
    ],
  },
  {
    id: 'tai-khoan',
    title: 'Tài khoản và hóa đơn',
    items: [
      {
        q: 'Hóa đơn lấy ở đâu?',
        a: 'Trong trang chi tiết booking, mỗi lần thanh toán thành công có một hóa đơn. Mở ra là in hoặc lưu PDF được ngay từ trình duyệt.',
      },
      {
        q: 'Một người đặt cho cả nhóm được không?',
        a: 'Được. Một tài khoản đặt được nhiều ghế, hoặc thuê nguyên phòng nếu phòng cho phép. Cần nhiều chỗ cho cả công ty thì gọi hotline để được xếp chỗ liền nhau.',
      },
      {
        q: 'Quên mật khẩu thì sao?',
        a: 'Hiện chưa có chức năng tự đặt lại mật khẩu trên web. Gọi hotline Webie để được hỗ trợ.',
      },
    ],
  },
];

/** Năm câu hay gặp nhất, hiện ở trang chủ. */
export const TOP_FAQ: FaqItem[] = [
  FAQ_GROUPS[0].items[0],
  FAQ_GROUPS[1].items[0],
  FAQ_GROUPS[2].items[1],
  FAQ_GROUPS[3].items[0],
  FAQ_GROUPS[0].items[1],
];
