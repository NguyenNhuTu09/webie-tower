import { BeforeInsert, BeforeUpdate, Column } from 'typeorm';

/**
 * created_at / updated_at do ứng dụng gán (UTC), không dùng DEFAULT CURRENT_TIMESTAMP
 * của database: MariaDB trên hosting chạy giờ +07:00, còn ứng dụng lưu mọi thời điểm theo UTC.
 * Lưu ý: repository.update() không chạy hook, nên tự truyền updatedAt: new Date() khi dùng nó.
 */
export abstract class TimestampedEntity {
  @Column({ name: 'created_at', type: 'datetime', precision: 3 })
  createdAt: Date;

  @Column({ name: 'updated_at', type: 'datetime', precision: 3 })
  updatedAt: Date;

  @BeforeInsert()
  protected setTimestamps(): void {
    const now = new Date();
    this.createdAt ??= now;
    this.updatedAt = now;
  }

  @BeforeUpdate()
  protected touch(): void {
    this.updatedAt = new Date();
  }
}
