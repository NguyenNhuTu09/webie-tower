import { Column, Entity, Index, PrimaryColumn } from 'typeorm';

/** Một refresh token (lưu SHA-256 của token, không lưu token gốc). */
@Entity('refresh_tokens')
export class RefreshTokenEntity {
  @PrimaryColumn({ length: 128 })
  id: string;

  @Index('idx_refresh_tokens_family')
  @Column({ name: 'family_id', length: 128 })
  familyId: string;

  @Index('idx_refresh_tokens_user')
  @Column({ name: 'user_id', length: 36 })
  userId: string;

  @Column({ name: 'created_at', type: 'datetime', precision: 3 })
  createdAt: Date;

  @Column({ name: 'expires_at', type: 'datetime', precision: 3 })
  expiresAt: Date;

  @Index('idx_refresh_tokens_family_expires')
  @Column({ name: 'family_expires_at', type: 'datetime', precision: 3 })
  familyExpiresAt: Date;

  @Column({ name: 'used_at', type: 'datetime', precision: 3, nullable: true })
  usedAt: Date | null;

  /** Claims của lần đăng nhập, lưu dạng chuỗi JSON. */
  @Column({ type: 'longtext', nullable: true })
  claims: string | null;
}

/** Các "chuỗi" refresh token đã bị thu hồi (đăng xuất, đổi mật khẩu, phát hiện token bị dùng lại). */
@Entity('refresh_token_revoked_families')
export class RevokedRefreshTokenFamilyEntity {
  @PrimaryColumn({ name: 'family_id', length: 128 })
  familyId: string;

  @Column({ name: 'revoked_at', type: 'datetime', precision: 3 })
  revokedAt: Date;
}
