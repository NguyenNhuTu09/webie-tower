/**
 * Ảnh thật của Webie Tower, lưu trên Cloudinary (folder `webie-tower/`).
 * Mọi ảnh lấy từ Unsplash, dùng tự do theo Unsplash License (https://unsplash.com/license);
 * nguồn và tác giả ghi ở đây và trong context của từng asset trên Cloudinary.
 */

const DEFAULT_CLOUD_NAME = 'dozs7ggs4';

/**
 * Tên cloud hợp lệ từ biến môi trường, hoặc cloud mặc định. Bảng điều khiển hosting đôi khi
 * buộc phải nhập giá trị, nên "none", "null", "-" hay chuỗi có ký tự lạ đều coi như để trống.
 */
export function resolveCloudName(value: string | undefined): string {
  const name = value?.trim() ?? '';
  if (!/^[a-z0-9][a-z0-9_-]*$/i.test(name) || ['none', 'null', 'undefined'].includes(name.toLowerCase())) {
    return DEFAULT_CLOUD_NAME;
  }
  return name;
}

/** Tên cloud Cloudinary. Không phải bí mật: nó nằm sẵn trong mọi URL ảnh. */
export const CLOUDINARY_CLOUD_NAME = resolveCloudName(process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME);

export type Photo = {
  /** public_id trên Cloudinary. */
  id: string;
  alt: string;
  /** Kích thước ảnh gốc, để giữ đúng tỉ lệ khi chưa tải xong. */
  width: number;
  height: number;
  credit: { name: string; source: string };
};

export const PHOTOS = {
  buildingCover: {
    id: 'webie-tower/building-facade-dusk',
    alt: 'Tòa nhà văn phòng nhiều tầng lúc hoàng hôn',
    width: 2400,
    height: 1600,
    credit: { name: 'Anastasia Yaroshenko', source: 'https://unsplash.com/photos/CMV9FKN9cJI' },
  },
  authPanel: {
    id: 'webie-tower/auth-facade-amber',
    alt: 'Mặt tiền tòa nhà ánh vàng trên nền trời xám xanh',
    width: 2400,
    height: 1615,
    credit: { name: 'Pavel Proshin', source: 'https://unsplash.com/photos/2BMlIck6k5k' },
  },
  coworking: {
    id: 'webie-tower/space-coworking',
    alt: 'Khu làm việc chung với bàn dài và đèn dây',
    width: 2400,
    height: 1600,
    credit: { name: 'Shridhar Gupta', source: 'https://unsplash.com/photos/dZxQn4VEv2M' },
  },
  privateRoom: {
    id: 'webie-tower/space-private-room',
    alt: 'Phòng họp riêng ốp gỗ với bàn bầu dục',
    width: 2400,
    height: 1600,
    credit: { name: 'John Renzzel', source: 'https://unsplash.com/photos/rr12y4qEbps' },
  },
  rooftop: {
    id: 'webie-tower/space-rooftop',
    alt: 'Sân thượng có bàn ghế nhìn ra thành phố lúc hoàng hôn',
    width: 2400,
    height: 1600,
    credit: { name: 'Garrett Parker', source: 'https://unsplash.com/photos/xQWLtlQb7L0' },
  },
  saigon: {
    id: 'webie-tower/city-saigon-river',
    alt: 'Tòa Bitexco và các cao ốc bên sông Sài Gòn',
    width: 2400,
    height: 1350,
    credit: { name: 'Peter Nguyen', source: 'https://unsplash.com/photos/soYzQJvctKI' },
  },
  teamMeeting: {
    id: 'webie-tower/team-meeting',
    alt: 'Một nhóm đang họp quanh bàn dài trong phòng họp sáng',
    width: 2400,
    height: 1602,
    credit: { name: 'Christina @ wocintechchat.com', source: 'https://unsplash.com/photos/ftCWdZOFZqo' },
  },
  deskLaptop: {
    id: 'webie-tower/desk-laptop',
    alt: 'Người làm việc với laptop trên bàn gỗ',
    width: 2400,
    height: 1600,
    credit: { name: 'Christin Hume', source: 'https://unsplash.com/photos/Hcfwew744z4' },
  },
  lounge: {
    id: 'webie-tower/lounge',
    alt: 'Khu tiếp khách có ghế bành và trần gỗ',
    width: 2400,
    height: 1348,
    credit: { name: 'Aalo Lens', source: 'https://unsplash.com/photos/QVVHV24DA_o' },
  },
} satisfies Record<string, Photo>;

/**
 * URL giao ảnh qua Cloudinary: luôn có f_auto,q_auto (định dạng và chất lượng tự chọn theo trình duyệt),
 * thêm c_limit,w_<width> khi cần ảnh nhỏ hơn bản gốc.
 */
export function cloudinaryUrl(publicId: string, { width, quality }: { width?: number; quality?: number } = {}) {
  const tx = ['f_auto', quality ? `q_${quality}` : 'q_auto'];
  if (width) tx.push('c_limit', `w_${Math.round(width)}`);
  return `https://res.cloudinary.com/${CLOUDINARY_CLOUD_NAME}/image/upload/${tx.join(',')}/${publicId}`;
}
