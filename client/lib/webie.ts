/**
 * Thông tin chung của Webie Vietnam, công ty làm ra Webie Tower, dùng ở footer và khối liên hệ.
 * Lấy theo webie.com.vn và ems.webie.com.vn (12/2026); đổi ở đây là đổi trên toàn site.
 */
export const WEBIE = {
  company: 'Webie Vietnam',
  address: 'Số 28 Mai Chí Thọ, P. An Phú, TP. Thủ Đức, TP. Hồ Chí Minh',
  mapQuery: '28 Mai Chí Thọ, An Phú, Thủ Đức, Hồ Chí Minh',
  hotline: { display: '0969 838 467', tel: '0969838467' },
  email: 'Huyen.dang@webie.com.vn',
  /** Zalo theo số hotline */
  zalo: 'https://zalo.me/0969838467',
  social: [
    { name: 'Facebook', href: 'https://www.facebook.com/Webie.Vietnam' },
    { name: 'LinkedIn', href: 'https://www.linkedin.com/company/webie-vietnam-co-ltd/' },
    { name: 'Instagram', href: 'https://www.instagram.com/webievietnam/' },
    { name: 'YouTube', href: 'https://www.youtube.com/@WebieVietnamProductionHouse' },
  ],
  /** Các site khác trong hệ sinh thái Webie, Webie Tower là site thứ ba. */
  sites: [
    { name: 'Webie Vietnam', href: 'https://webie.com.vn/', text: 'Thiết kế website, digital marketing và giải pháp IT cho doanh nghiệp.' },
    { name: 'Webie EMS', href: 'https://ems.webie.com.vn/', text: 'Quản lý sự kiện: đăng ký, vé điện tử, check-in bằng mã QR, báo cáo theo thời gian thực.' },
  ],
  /** Logo con ong của Webie trên Cloudinary (tải từ webie.com.vn). */
  logo: { id: 'webie-tower/brand/webie-logo-bee', width: 320, height: 243 },
} as const;

/** Bản đồ Google nhúng, không cần API key. */
export const WEBIE_MAP_EMBED = `https://maps.google.com/maps?q=${encodeURIComponent(WEBIE.mapQuery)}&z=16&output=embed`;
export const WEBIE_MAP_LINK = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(WEBIE.mapQuery)}`;
