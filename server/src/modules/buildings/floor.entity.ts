import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
  type Relation,
} from 'typeorm';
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
}
