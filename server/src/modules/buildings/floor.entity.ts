import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
  type Relation,
} from 'typeorm';
import type { FloorPhoto, FloorPlan, PlanPoint } from '../../common/plan.js';
import { TimestampedEntity } from '../../common/timestamped.entity.js';
import { Building } from './building.entity.js';

@Entity('floors')
@Unique('uq_floors_building_number', ['buildingId', 'floorNumber'])
export class Floor extends TimestampedEntity {
  @PrimaryGeneratedColumn({ unsigned: true })
  id: number;

  @Column({ name: 'building_id', type: 'int', unsigned: true })
  buildingId: number;

  @ManyToOne(() => Building, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'building_id' })
  building?: Relation<Building>;

  /** Số thứ tự để sắp xếp; âm cho tầng hầm. */
  @Column({ name: 'floor_number', type: 'int' })
  floorNumber: number;

  @Column({ length: 100 })
  name: string;

  /** Mô tả ngắn hiển thị cạnh tên tầng, vd. "21 chỗ: 16 bàn + 5 quầy cửa sổ". */
  @Column({ type: 'varchar', length: 500, nullable: true })
  description: string | null;

  /** false: tầng chỉ để xem (rooftop cafe, hầm xe), không có chỗ đặt. */
  @Column({ name: 'is_bookable', type: 'boolean', default: true })
  isBookable: boolean;

  /** Tiện ích của tầng, mỗi phần tử một dòng. */
  @Column({ type: 'simple-json', nullable: true })
  amenities: string[] | null;

  /** Ảnh isometric của tầng và các nhãn chỉ để xem. */
  @Column({ type: 'simple-json', nullable: true })
  plan: FloorPlan | null;

  /** Vùng của tầng trên ảnh mặt tiền (buildings.facade). */
  @Column({ name: 'facade_shape', type: 'simple-json', nullable: true })
  facadeShape: PlanPoint[] | null;

  /** Ảnh phối cảnh của tầng, theo thứ tự hiển thị. */
  @Column({ type: 'simple-json', nullable: true })
  photos: FloorPhoto[] | null;
}
