// Tạo tài khoản Admin đầu tiên và dữ liệu mẫu (1 tòa nhà, 2 tầng, 2 phòng, ghế).
// Chạy: npm run db:seed  (an toàn khi chạy lại: phần nào đã có thì bỏ qua)
import '../load-env.js';
import { PasswordHasher } from '@nestjs/authentication';
import { DataSource } from 'typeorm';
import { Building } from '../modules/buildings/building.entity.js';
import { Floor } from '../modules/buildings/floor.entity.js';
import { Room } from '../modules/rooms/room.entity.js';
import { Seat } from '../modules/rooms/seat.entity.js';
import { User, UserRole, UserStatus } from '../modules/users/user.entity.js';
import { buildDataSourceOptions } from './typeorm.options.js';

const adminEmail = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase();
const adminPassword = process.env.SEED_ADMIN_PASSWORD;
if (!adminEmail || !adminPassword || adminPassword.length < 8) {
  console.error('Cần SEED_ADMIN_EMAIL và SEED_ADMIN_PASSWORD (>= 8 ký tự) trong server/.env');
  process.exit(1);
}

const dataSource = new DataSource(buildDataSourceOptions());
await dataSource.initialize();

try {
  const ran = await dataSource.runMigrations();
  if (ran.length > 0) console.log(`Đã chạy migration: ${ran.map((m) => m.name).join(', ')}`);

  await dataSource.transaction(async (manager) => {
    const users = manager.getRepository(User);
    if (await users.existsBy({ email: adminEmail })) {
      console.log(`Admin ${adminEmail} đã có, bỏ qua.`);
    } else {
      await users.save(
        users.create({
          email: adminEmail,
          passwordHash: await new PasswordHasher().hash(adminPassword),
          fullName: 'Quản trị viên',
          phone: null,
          role: UserRole.ADMIN,
          status: UserStatus.ACTIVE,
        }),
      );
      console.log(`Đã tạo Admin: ${adminEmail}`);
    }

    const buildings = manager.getRepository(Building);
    if ((await buildings.count()) > 0) {
      console.log('Đã có tòa nhà, bỏ qua dữ liệu mẫu.');
      return;
    }

    // Dữ liệu mẫu để test API; giá chỉ là ví dụ (VND).
    const building = await buildings.save(
      buildings.create({
        name: 'Webie Tower',
        address: 'Địa chỉ mẫu, TP. Hồ Chí Minh',
        description: 'Tầng 1 là khu coworking mở cửa 7:00–22:00, tầng 2 có phòng riêng cho nhóm nhỏ. Có chỗ gửi xe máy dưới hầm.',
        managerId: null,
      }),
    );
    const floors = manager.getRepository(Floor);
    const floor1 = await floors.save(floors.create({ buildingId: building.id, floorNumber: 1, name: 'Tầng 1' }));
    const floor2 = await floors.save(floors.create({ buildingId: building.id, floorNumber: 2, name: 'Tầng 2' }));

    const rooms = manager.getRepository(Room);
    const openSpace = await rooms.save(
      rooms.create({
        floorId: floor1.id,
        name: 'Open Space A',
        capacity: 12,
        layout: { rows: 3, cols: 4 },
        isWholeRentable: false,
        priceDay: null,
        priceWeek: null,
        priceMonth: null,
        priceYear: null,
      }),
    );
    const privateRoom = await rooms.save(
      rooms.create({
        floorId: floor2.id,
        name: 'Phòng riêng 201',
        capacity: 6,
        layout: { rows: 2, cols: 3 },
        isWholeRentable: true,
        priceDay: 1_200_000,
        priceWeek: 6_000_000,
        priceMonth: 20_000_000,
        priceYear: 216_000_000,
      }),
    );

    const seats = manager.getRepository(Seat);
    const seatRows: Seat[] = [];
    for (const room of [openSpace, privateRoom]) {
      const { rows, cols } = room.layout!;
      const prefix = room.id === openSpace.id ? 'A' : 'B';
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          seatRows.push(
            seats.create({
              roomId: room.id,
              code: `${prefix}-${String(y * cols + x + 1).padStart(2, '0')}`,
              posX: x,
              posY: y,
              rotation: 0,
              priceDay: 100_000,
              priceWeek: 500_000,
              priceMonth: 1_800_000,
              priceYear: 19_000_000,
            }),
          );
        }
      }
    }
    await seats.save(seatRows);
    console.log(`Đã tạo dữ liệu mẫu: 1 tòa nhà, 2 tầng, 2 phòng, ${seatRows.length} ghế.`);
  });
} finally {
  await dataSource.destroy();
}
