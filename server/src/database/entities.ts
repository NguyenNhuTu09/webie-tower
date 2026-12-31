import { User } from '../modules/users/user.entity.js';
import {
  RefreshTokenEntity,
  RevokedRefreshTokenFamilyEntity,
} from '../modules/auth/refresh-token.entity.js';
import { Building } from '../modules/buildings/building.entity.js';
import { Floor } from '../modules/buildings/floor.entity.js';
import { Room } from '../modules/rooms/room.entity.js';
import { Seat } from '../modules/rooms/seat.entity.js';
import { Booking } from '../modules/bookings/booking.entity.js';
import { Payment } from '../modules/payments/payment.entity.js';
import { Invoice } from '../modules/payments/invoice.entity.js';
import { InitialSchema1765100000000 } from './migrations/1765100000000-initial-schema.js';
import { BookingNotifications1765200000000 } from './migrations/1765200000000-booking-notifications.js';
import { FloorPlans1765300000000 } from './migrations/1765300000000-floor-plans.js';
import { HourlyBooking1765400000000 } from './migrations/1765400000000-hourly-booking.js';
import { RoomCombines1765500000000 } from './migrations/1765500000000-room-combines.js';
import { BookingDeposit1765600000000 } from './migrations/1765600000000-booking-deposit.js';
import { FloorPhotos1765700000000 } from './migrations/1765700000000-floor-photos.js';
import { YearlyPrices1765800000000 } from './migrations/1765800000000-yearly-prices.js';
import { PriceList20261765900000000 } from './migrations/1765900000000-price-list-2026.js';
import { CustomerInvoices1766000000000 } from './migrations/1766000000000-customer-invoices.js';

export const ENTITIES = [
  User,
  RefreshTokenEntity,
  RevokedRefreshTokenFamilyEntity,
  Building,
  Floor,
  Room,
  Seat,
  Booking,
  Payment,
  Invoice,
];

/** Thêm migration mới vào cuối danh sách. */
export const MIGRATIONS = [
  InitialSchema1765100000000,
  BookingNotifications1765200000000,
  FloorPlans1765300000000,
  HourlyBooking1765400000000,
  RoomCombines1765500000000,
  BookingDeposit1765600000000,
  FloorPhotos1765700000000,
  YearlyPrices1765800000000,
  PriceList20261765900000000,
  CustomerInvoices1766000000000,
];
