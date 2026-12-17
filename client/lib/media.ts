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
  lobbyReception: {
    id: 'webie-tower/lobby-reception',
    alt: 'Sảnh tòa nhà có quầy lễ tân và thang máy',
    width: 2400,
    height: 1350,
    credit: { name: 'Aalo Lens', source: 'https://unsplash.com/photos/b08Pe9MV_eU' },
  },
  meetingPod: {
    id: 'webie-tower/meeting-pod',
    alt: 'Box họp nhỏ cách âm có ghế ngồi và bàn',
    width: 2400,
    height: 1600,
    credit: { name: 'Essentielle', source: 'https://unsplash.com/photos/xT8xDvchkFk' },
  },
  pantryCoffee: {
    id: 'webie-tower/pantry-coffee',
    alt: 'Tách cà phê nóng trên quầy pantry',
    width: 2400,
    height: 1600,
    credit: { name: 'Clay Banks', source: 'https://unsplash.com/photos/Sv_3PDNZyQ0' },
  },
  saigonDusk: {
    id: 'webie-tower/city-saigon-dusk',
    alt: 'Bờ sông Sài Gòn và các cao ốc lúc hoàng hôn',
    width: 2400,
    height: 1601,
    credit: { name: 'Tron Le', source: 'https://unsplash.com/photos/wUk2U5Wirxg' },
  },
  hotDeskRows: {
    id: 'webie-tower/hot-desk-rows',
    alt: 'Khu làm việc mở với các dãy bàn và máy tính',
    width: 2400,
    height: 1600,
    credit: { name: 'Petr', source: 'https://unsplash.com/photos/Ugnm0F4e00U' },
  },
  meetingRoom: {
    id: 'webie-tower/meeting-room-oval',
    alt: 'Phòng họp kính với bàn dài và ghế xoay',
    width: 2400,
    height: 1600,
    credit: { name: 'Benjamin Child', source: 'https://unsplash.com/photos/GWe0dlVD9e0' },
  },
  eventAudience: {
    id: 'webie-tower/event-audience',
    alt: 'Khán giả ngồi nghe thuyết trình trong hội trường',
    width: 2400,
    height: 1600,
    credit: { name: 'Product School', source: 'https://unsplash.com/photos/-GajrOEN6m4' },
  },
  windowDesk: {
    id: 'webie-tower/window-desk-city',
    alt: 'Người làm việc bên bàn cạnh cửa kính nhìn ra thành phố',
    width: 2400,
    height: 1800,
    credit: { name: 'Gorilla ROI', source: 'https://unsplash.com/photos/nwQbGL5-Yd0' },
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
