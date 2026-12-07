import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  type Relation,
} from 'typeorm';
import { TimestampedEntity } from '../../common/timestamped.entity.js';
import { User } from '../users/user.entity.js';

export enum BuildingStatus {
  ACTIVE = 'ACTIVE',
  INACTIVE = 'INACTIVE',
}

@Entity('buildings')
export class Building extends TimestampedEntity {
  @PrimaryGeneratedColumn({ unsigned: true })
  id: number;

  @Column({ length: 150 })
  name: string;

  @Column({ length: 255 })
  address: string;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({ type: 'enum', enum: BuildingStatus, default: BuildingStatus.ACTIVE })
  status: BuildingStatus;

  @Index('idx_buildings_manager')
  @Column({ name: 'manager_id', type: 'int', unsigned: true, nullable: true })
  managerId: number | null;

  @ManyToOne(() => User, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'manager_id' })
  manager?: Relation<User> | null;
}
