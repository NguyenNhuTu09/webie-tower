// Tạo tòa "Webie Tower" 9 tầng theo mẫu slot_web: ảnh mặt tiền, ảnh isometric từng tầng,
// vùng bấm của phòng và điểm của ghế. Giá theo bảng giá 2026 (migration 1765900000000-price-list-2026), sửa được trong trang quản trị.
// Chạy: npm run db:seed:webie-tower  (chạy lại an toàn: đã có tòa Webie Tower có ảnh mặt tiền thì bổ sung
// phần còn thiếu (hội trường gộp tầng 7) và đồng bộ sơ đồ theo bản mẫu mới nhất: ảnh, toạ độ, mô tả, ảnh phối cảnh)
import '../load-env.js';
import { DataSource, Not, IsNull, type EntityManager } from 'typeorm';
import type { FloorPhoto, FloorPlan } from '../common/plan.js';
import { Building } from '../modules/buildings/building.entity.js';
import { Floor } from '../modules/buildings/floor.entity.js';
import { Room, RoomType } from '../modules/rooms/room.entity.js';
import { setCombines } from '../modules/rooms/room-combines.js';
import { Seat, SeatKind } from '../modules/rooms/seat.entity.js';
import { buildDataSourceOptions } from './typeorm.options.js';
import { WEBIE_TOWER_FACADE_BANDS, WEBIE_TOWER_FLOORS } from './webie-tower-plan.data.js';

const BUILDING_NAME = 'Webie Tower';
const IMAGE_DIR = '/webie-tower';
const FLOOR_SIZE = { width: 2000, height: 1250 };

interface RoomSeed {
  key: string;
  name: string;
  type: RoomType;
  /** Giá thuê nguyên phòng theo tháng (VND), hợp đồng 6 tháng. */
  priceMonth?: number;
  /** Giá tháng khi ký hợp đồng 12 tháng; giá năm = 12 × số này. Không có thì giá năm = 12 tháng giảm 10%. */
  priceMonthYearly?: number;
  /** Số tháng cọc riêng của phòng (mặc định theo DEPOSIT_MONTHS). */
  depositMonths?: number;
  /** Giá thuê nguyên phòng theo giờ (VND). */
  priceHour?: number;
}

interface FloorSeed {
  code: string;
  floorNumber: number;
  name: string;
  description: string;
  isBookable: boolean;
  amenities?: string[];
  rooms?: RoomSeed[];
  /** Phòng gộp: hội trường gồm mọi phòng của tầng, có ảnh tầng riêng (vd. floor_F07H.webp). */
  hall?: { key: string; name: string; layout: string; priceHour: number };
  /** Tầng hot desk: một phòng chứa các ghế lẻ. */
  hotDesk?: { key: string; name: string; seatPrefix: string };
  /** Ảnh phối cảnh: [tên file trong /webie-tower/photos (không đuôi), chú thích, ảnh của bố trí hội trường?] */
  photos?: Array<[string, string, boolean?]>;
}

function floorPhotos(seed: FloorSeed): FloorPhoto[] | null {
  if (!seed.photos?.length) return null;
  return seed.photos.map(([file, caption, forHall]) => ({ image: `${IMAGE_DIR}/photos/${file}.webp`, caption, forHall: forHall ?? false }));
}

/** Giá năm = 12 tháng giảm 10%, làm tròn tới 100.000 ₫ (khớp migration 1765800000000-yearly-prices). */
const yearlyPrice = (month: number) => Math.round((month * 12 * 0.9) / 100_000) * 100_000;
const HOT_DESK_PRICES = { priceDay: 150_000, priceWeek: null, priceMonth: 2_500_000, priceYear: yearlyPrice(2_500_000) };

const FLOORS: FloorSeed[] = [
  {
    code: 'RF',
    floorNumber: 8,
    name: 'Rooftop Cafe',
    description: 'Cafe & bar sân thượng · tối đa 15 khách',
    isBookable: false,
    amenities: ['Quầy bar dưới pergola gỗ', 'Hốc ngồi vòm + lounge sofa', 'Lan can kính cao 1,1 m', 'Mở cửa 7:00–23:00'],
    photos: [
      ['rf_01', 'Toàn cảnh rooftop'],
      ['rf_02', 'Quầy bar dưới pergola'],
      ['rf_03', 'Lounge sofa nhìn ra phố'],
    ],
  },
  {
    code: 'F07',
    floorNumber: 7,
    name: 'Phòng họp & Hội nghị',
    description: 'Vách di động: 3 phòng họp hoặc gộp thành hội trường 40 chỗ',
    isBookable: true,
    rooms: [
      { key: 'F07_MEETING_01', name: 'Phòng họp Lớn', type: RoomType.MEETING, priceHour: 350_000 },
      { key: 'F07_MEETING_02', name: 'Phòng họp Nhỏ', type: RoomType.MEETING, priceHour: 150_000 },
      { key: 'F07_MEETING_03', name: 'Phòng họp Vừa', type: RoomType.MEETING, priceHour: 220_000 },
    ],
    hall: { key: 'F07_HALL_04', name: 'Hội trường tầng 7', layout: 'F07H', priceHour: 900_000 },
    photos: [
      ['07_phong_hop', 'Phòng họp lớn 10 chỗ'],
      ['08_hoi_nghi_toan_san', 'Hội nghị toàn sàn 40 chỗ', true],
    ],
  },
  {
    code: 'F06',
    floorNumber: 6,
    name: 'Văn phòng trọn tầng',
    description: 'Nguyên tầng 70 m², 12 chỗ · thuê theo tháng hoặc năm',
    isBookable: true,
    rooms: [
      { key: 'F06_OFFICE_01', name: 'Văn phòng F06', type: RoomType.OFFICE, priceMonth: 46_000_000, priceMonthYearly: 42_000_000, depositMonths: 2 },
    ],
    photos: [['06_van_phong_tron_tang', 'Văn phòng trọn tầng']],
  },
  {
    code: 'F05',
    floorNumber: 5,
    name: 'Văn phòng trọn tầng',
    description: 'Nguyên tầng 70 m², 12 chỗ · thuê theo tháng hoặc năm',
    isBookable: true,
    rooms: [
      { key: 'F05_OFFICE_01', name: 'Văn phòng F05', type: RoomType.OFFICE, priceMonth: 46_000_000, priceMonthYearly: 42_000_000, depositMonths: 2 },
    ],
    photos: [['06_van_phong_tron_tang', 'Văn phòng trọn tầng']],
  },
  {
    code: 'F04',
    floorNumber: 4,
    name: 'Văn phòng nhỏ',
    description: '3 văn phòng riêng 4–8 chỗ · thuê theo tháng hoặc năm',
    isBookable: true,
    rooms: [
      { key: 'F04_OFFICE_01', name: 'Văn phòng 4.01', type: RoomType.OFFICE, priceMonth: 26_000_000, priceMonthYearly: 24_000_000 },
      { key: 'F04_OFFICE_02', name: 'Văn phòng 4.02', type: RoomType.OFFICE, priceMonth: 14_000_000, priceMonthYearly: 13_000_000 },
      { key: 'F04_OFFICE_03', name: 'Văn phòng 4.03', type: RoomType.OFFICE, priceMonth: 14_500_000, priceMonthYearly: 13_500_000 },
    ],
    photos: [['05_van_phong_nho', 'Văn phòng 4.01 · 8 chỗ']],
  },
  {
    code: 'F03',
    floorNumber: 3,
    name: 'Hot desk B',
    description: '21 chỗ: 16 bàn + 5 quầy cửa sổ · locker, quầy nước',
    isBookable: true,
    hotDesk: { key: 'F03_FLEX_01', name: 'Hot desk B', seatPrefix: '3' },
    photos: [
      ['03_hot_desk_cua_so', 'Hot desk nhìn ra cửa sổ'],
      ['04_hot_desk_quay_nuoc', 'Quầy nước & bàn đứng'],
    ],
  },
  {
    code: 'F02',
    floorNumber: 2,
    name: 'Hot desk A',
    description: '21 chỗ: 16 bàn + 5 quầy cửa sổ · locker, quầy nước',
    isBookable: true,
    hotDesk: { key: 'F02_FLEX_01', name: 'Hot desk A', seatPrefix: '2' },
    photos: [
      ['04_hot_desk_quay_nuoc', 'Quầy nước & bàn đứng'],
      ['03_hot_desk_cua_so', 'Hot desk nhìn ra cửa sổ'],
    ],
  },
  {
    code: 'F01',
    floorNumber: 1,
    name: 'Sảnh & box họp',
    description: 'Lễ tân · 2 box họp 2 người · góc máy in · pantry nhỏ',
    isBookable: true,
    amenities: [
      'Lễ tân 8:00–18:00, nhận thư & bưu phẩm',
      'Góc máy in đa năng: in, scan, photocopy',
      'Dịch vụ văn phòng ảo: địa chỉ đăng ký kinh doanh',
      'Pantry nhỏ: bếp, lò hâm, tủ lạnh (không ngồi)',
      'WC ở nhà phụ sân sau',
    ],
    rooms: [
      { key: 'F01_POD_01', name: 'Box họp 1', type: RoomType.POD, priceHour: 80_000 },
      { key: 'F01_POD_02', name: 'Box họp 2', type: RoomType.POD, priceHour: 80_000 },
    ],
    photos: [
      ['01_sanh_le_tan', 'Sảnh & quầy lễ tân'],
      ['02_sanh_box_hop_may_in', 'Box họp & góc máy in'],
    ],
  },
  {
    code: 'B1',
    floorNumber: -1,
    name: 'Hầm xe máy',
    description: 'Hầm lửng −1,5 m · 25 chỗ xe máy · dốc 1 làn',
    isBookable: false,
    amenities: ['Dốc 1 làn 1,5 m, độ dốc 20%, có đèn tín hiệu', 'Bể nước + bơm chữa cháy', 'Thang bộ lên sảnh', 'Thang máy không xuống hầm (PCCC)'],
  },
];

/** Số cột của lưới dự phòng cho ghế hot desk (khi xem dạng lưới thay cho ảnh). */
const HOT_DESK_GRID_COLS = 7;

function floorPlan(code: string): FloorPlan {
  return {
    image: `${IMAGE_DIR}/floor_${code}.webp`,
    ...FLOOR_SIZE,
    labels: WEBIE_TOWER_FLOORS[code].labels.map((l) => ({ title: l.t, subtitle: l.s || null, point: l.pt })),
  };
}

async function seedFloor(manager: EntityManager, buildingId: number, seed: FloorSeed): Promise<string> {
  const data = WEBIE_TOWER_FLOORS[seed.code];
  const plan = floorPlan(seed.code);
  const floor = await manager.getRepository(Floor).save(
    manager.getRepository(Floor).create({
      buildingId,
      floorNumber: seed.floorNumber,
      name: seed.name,
      description: seed.description,
      isBookable: seed.isBookable,
      amenities: seed.amenities ?? null,
      plan,
      facadeShape: WEBIE_TOWER_FACADE_BANDS[seed.code] ?? null,
      photos: floorPhotos(seed),
    }),
  );

  const roomRepo = manager.getRepository(Room);
  const unit = (key: string) => {
    const found = data.units.find((u) => u.id === key);
    if (!found) throw new Error(`Không có toạ độ cho ${key}`);
    return found;
  };

  for (const room of seed.rooms ?? []) {
    const u = unit(room.key);
    const rentable = room.priceMonth !== undefined || room.priceHour !== undefined;
    await roomRepo.save(
      roomRepo.create({
        floorId: floor.id,
        name: room.name,
        capacity: u.capacity,
        type: room.type,
        planKey: room.key,
        planShape: { points: u.poly, label: u.lab },
        layout: null,
        isWholeRentable: rentable,
        priceHour: room.priceHour ?? null,
        priceDay: null,
        priceWeek: null,
        priceMonth: room.priceMonth ?? null,
        priceYear:
          room.priceMonthYearly !== undefined ? room.priceMonthYearly * 12 : room.priceMonth !== undefined ? yearlyPrice(room.priceMonth) : null,
        depositMonths: room.depositMonths ?? null,
      }),
    );
  }

  if (seed.hotDesk) {
    const u = unit(seed.hotDesk.key);
    const rows = Math.ceil(data.seats.length / HOT_DESK_GRID_COLS);
    const room = await roomRepo.save(
      roomRepo.create({
        floorId: floor.id,
        name: seed.hotDesk.name,
        capacity: data.seats.length,
        type: RoomType.HOT_DESK,
        planKey: seed.hotDesk.key,
        planShape: { points: u.poly, label: u.lab },
        layout: { rows, cols: HOT_DESK_GRID_COLS },
        isWholeRentable: false,
        priceDay: null,
        priceWeek: null,
        priceMonth: null,
        priceYear: null,
      }),
    );
    const seatRepo = manager.getRepository(Seat);
    await seatRepo.save(
      data.seats.map((s, i) =>
        seatRepo.create({
          roomId: room.id,
          code: `${seed.hotDesk!.seatPrefix}-${String(i + 1).padStart(2, '0')}`,
          posX: i % HOT_DESK_GRID_COLS,
          posY: Math.floor(i / HOT_DESK_GRID_COLS),
          rotation: 0,
          kind: s.kind === 'bar' ? SeatKind.WINDOW_BAR : SeatKind.DESK,
          planPoint: s.pt,
          ...HOT_DESK_PRICES,
        }),
      ),
    );
  }

  if (seed.hall) await seedHall(manager, floor, seed.hall);
  const roomCount = (seed.rooms?.length ?? 0) + (seed.hotDesk ? 1 : 0) + (seed.hall ? 1 : 0);
  return `${seed.code}: ${roomCount} phòng${seed.hotDesk ? `, ${data.seats.length} ghế` : ''}`;
}

/** Hội trường gộp mọi phòng hiện có của tầng; ảnh và vùng bấm lấy từ bố trí `hall.layout`. */
async function seedHall(manager: EntityManager, floor: Pick<Floor, 'id'>, hall: NonNullable<FloorSeed['hall']>): Promise<Room> {
  const unit = WEBIE_TOWER_FLOORS[hall.layout].units.find((u) => u.id === hall.key);
  if (!unit) throw new Error(`Không có toạ độ cho ${hall.key}`);
  const roomRepo = manager.getRepository(Room);
  const parts = (await roomRepo.findBy({ floorId: floor.id })).filter((p) => p.planKey !== hall.key);
  const room = await roomRepo.save(
    roomRepo.create({
      floorId: floor.id,
      name: hall.name,
      capacity: unit.capacity,
      type: RoomType.HALL,
      planKey: hall.key,
      planShape: { points: unit.poly, label: unit.lab },
      planImage: { image: `${IMAGE_DIR}/floor_${hall.layout}.webp`, ...FLOOR_SIZE },
      layout: null,
      isWholeRentable: true,
      priceHour: hall.priceHour,
      priceDay: null,
      priceWeek: null,
      priceMonth: null,
      priceYear: null,
    }),
  );
  await setCombines(manager, room, parts.map((p) => p.id).sort((a, b) => a - b));
  return room;
}

/** Tòa đã tạo từ trước bước phòng gộp: thêm hội trường còn thiếu. */
async function upgradeExisting(manager: EntityManager, buildingId: number): Promise<string[]> {
  const done: string[] = [];
  for (const seed of FLOORS) {
    if (!seed.hall) continue;
    const floor = await manager.getRepository(Floor).findOneBy({ buildingId, floorNumber: seed.floorNumber });
    if (!floor) continue;
    const existing = await manager.getRepository(Room).findOneBy({ floorId: floor.id, planKey: seed.hall.key });
    if (!existing) {
      await seedHall(manager, floor, seed.hall);
      done.push(`${seed.code}: thêm ${seed.hall.name}`);
      continue;
    }
    // Hội trường có sẵn mà chưa gộp phòng nào (vd. sau khi migration bị revert rồi chạy lại): gộp lại.
    const [{ count }] = await manager.query<Array<{ count: string | number }>>(
      'SELECT COUNT(*) AS count FROM room_combines WHERE hall_room_id = ?',
      [existing.id],
    );
    if (Number(count) > 0) continue;
    const parts = (await manager.getRepository(Room).findBy({ floorId: floor.id })).filter((p) => p.id !== existing.id);
    await setCombines(manager, existing, parts.map((p) => p.id).sort((a, b) => a - b));
    if (!existing.planImage) {
      await manager.getRepository(Room).update(existing.id, { planImage: { image: `${IMAGE_DIR}/floor_${seed.hall.layout}.webp`, ...FLOOR_SIZE } });
    }
    done.push(`${seed.code}: gộp lại ${seed.hall.name}`);
  }
  return done;
}

/**
 * Đồng bộ sơ đồ của tòa đã có theo bản mẫu mới nhất: ảnh mặt tiền, mô tả / tiện ích / nhãn / vùng mặt tiền /
 * ảnh phối cảnh của từng tầng, vùng bấm và sức chứa của phòng (theo planKey). Không đụng giá, trạng thái, booking.
 */
async function syncLayout(manager: EntityManager, buildingId: number): Promise<string[]> {
  const changed: string[] = [];
  const floorRepo = manager.getRepository(Floor);
  const roomRepo = manager.getRepository(Room);
  for (const seed of FLOORS) {
    const floor = await floorRepo.findOneBy({ buildingId, floorNumber: seed.floorNumber });
    if (!floor) continue;
    const next = {
      description: seed.description,
      amenities: seed.amenities ?? null,
      plan: floorPlan(seed.code),
      facadeShape: WEBIE_TOWER_FACADE_BANDS[seed.code] ?? null,
      photos: floorPhotos(seed),
    };
    const fields = (Object.keys(next) as Array<keyof typeof next>).filter((k) => JSON.stringify(floor[k]) !== JSON.stringify(next[k]));
    if (fields.length > 0) await floorRepo.update(floor.id, Object.fromEntries(fields.map((k) => [k, next[k]])));

    let rooms = 0;
    const units = [...WEBIE_TOWER_FLOORS[seed.code].units, ...(seed.hall ? WEBIE_TOWER_FLOORS[seed.hall.layout].units : [])];
    for (const room of await roomRepo.findBy({ floorId: floor.id })) {
      const unit = units.find((u) => u.id === room.planKey);
      if (!unit) continue;
      const shape = { points: unit.poly, label: unit.lab };
      const capacity = room.type === RoomType.HOT_DESK ? room.capacity : unit.capacity;
      if (JSON.stringify(room.planShape) === JSON.stringify(shape) && room.capacity === capacity) continue;
      await roomRepo.update(room.id, { planShape: shape, capacity });
      rooms++;
    }
    if (fields.length > 0 || rooms > 0) {
      changed.push(`${seed.code}: ${[...fields, ...(rooms > 0 ? [`${rooms} phòng`] : [])].join(', ')}`);
    }
  }
  return changed;
}

const dataSource = new DataSource(buildDataSourceOptions());
await dataSource.initialize();

try {
  const ran = await dataSource.runMigrations();
  if (ran.length > 0) console.log(`Đã chạy migration: ${ran.map((m) => m.name).join(', ')}`);

  await dataSource.transaction(async (manager) => {
    const buildings = manager.getRepository(Building);
    const existing = await buildings.findOneBy({ name: BUILDING_NAME, facade: Not(IsNull()) });
    if (existing) {
      const done = await upgradeExisting(manager, existing.id);
      const synced = await syncLayout(manager, existing.id);
      if (synced.length > 0) done.push(`cập nhật sơ đồ ${synced.join('; ')}`);
      if (existing.facade?.image !== `${IMAGE_DIR}/facade.webp`) {
        await buildings.update(existing.id, { facade: { image: `${IMAGE_DIR}/facade.webp`, width: 1100, height: 1500 } });
      }
      console.log(
        done.length > 0
          ? `Đã có tòa ${BUILDING_NAME} (id ${existing.id}), bổ sung: ${done.join('; ')}.`
          : `Đã có tòa ${BUILDING_NAME} có sơ đồ ảnh (id ${existing.id}), không có gì để thêm.`,
      );
      return;
    }
    const sameName = await buildings.countBy({ name: BUILDING_NAME });
    if (sameName > 0) {
      console.log(`Lưu ý: đã có ${sameName} tòa tên "${BUILDING_NAME}" (dữ liệu mẫu cũ); nên đổi tên tòa cũ để khỏi nhầm.`);
    }

    const building = await buildings.save(
      buildings.create({
        name: BUILDING_NAME,
        address: 'Địa chỉ mẫu, TP. Hồ Chí Minh',
        description:
          'Tòa coworking & văn phòng 7 tầng: hot desk tầng 2–3, văn phòng riêng tầng 4–6, phòng họp và hội trường tầng 7, cafe sân thượng.',
        facade: { image: `${IMAGE_DIR}/facade.webp`, width: 1100, height: 1500 },
        managerId: null,
      }),
    );
    const lines: string[] = [];
    for (const floor of FLOORS) lines.push(await seedFloor(manager, building.id, floor));
    console.log(`Đã tạo tòa ${BUILDING_NAME} (id ${building.id}): ${lines.join('; ')}.`);
  });
} finally {
  await dataSource.destroy();
}
