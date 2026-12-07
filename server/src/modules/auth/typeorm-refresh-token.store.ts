import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  AuthenticationStorage,
  type RefreshTokenRecord,
  type RefreshTokenStore,
} from '@nestjs/authentication';
import { LessThan, Repository } from 'typeorm';
import {
  RefreshTokenEntity,
  RevokedRefreshTokenFamilyEntity,
} from './refresh-token.entity.js';

/**
 * Lưu refresh token trong MariaDB thay vì RAM, để token không mất khi server
 * khởi động lại (và vì @nestjs/authentication từ chối chạy production với RAM).
 */
@Injectable()
export class TypeOrmRefreshTokenStore implements RefreshTokenStore {
  constructor(
    @InjectRepository(RefreshTokenEntity)
    private readonly tokens: Repository<RefreshTokenEntity>,
    @InjectRepository(RevokedRefreshTokenFamilyEntity)
    private readonly revokedFamilies: Repository<RevokedRefreshTokenFamilyEntity>,
    storage: AuthenticationStorage,
  ) {
    storage.registerSource({ refreshTokens: this });
  }

  async getRefreshToken(id: string): Promise<RefreshTokenRecord | undefined> {
    const row = await this.tokens.findOneBy({ id });
    if (!row) return undefined;
    return {
      id: row.id,
      familyId: row.familyId,
      userId: row.userId,
      createdAt: row.createdAt,
      expiresAt: row.expiresAt,
      familyExpiresAt: row.familyExpiresAt,
      usedAt: row.usedAt ?? undefined,
      claims: row.claims ? (JSON.parse(row.claims) as Record<string, unknown>) : undefined,
    };
  }

  async saveRefreshToken(record: RefreshTokenRecord): Promise<void> {
    // Dọn các token đã hết hạn tuyệt đối, để bảng không phình mãi.
    await this.tokens.delete({ familyExpiresAt: LessThan(new Date()) });
    await this.tokens.insert({
      id: record.id,
      familyId: record.familyId,
      userId: record.userId,
      createdAt: record.createdAt,
      expiresAt: record.expiresAt,
      familyExpiresAt: record.familyExpiresAt,
      usedAt: record.usedAt ?? null,
      claims: record.claims ? JSON.stringify(record.claims) : null,
    });
  }

  /** Một câu UPDATE có điều kiện: trong nhiều request đồng thời, chỉ đúng một cái thành công. */
  async markRefreshTokenUsed(id: string, at: Date): Promise<boolean> {
    const result = await this.tokens
      .createQueryBuilder()
      .update()
      .set({ usedAt: at })
      .where('id = :id AND used_at IS NULL', { id })
      .execute();
    return result.affected === 1;
  }

  async revokeRefreshTokenFamily(familyId: string): Promise<void> {
    await this.revokedFamilies
      .createQueryBuilder()
      .insert()
      .values({ familyId, revokedAt: new Date() })
      .orIgnore()
      .execute();
  }

  isRefreshTokenFamilyRevoked(familyId: string): Promise<boolean> {
    return this.revokedFamilies.existsBy({ familyId });
  }

  async revokeUserRefreshTokens(userId: string): Promise<void> {
    const families = await this.tokens
      .createQueryBuilder('token')
      .select('DISTINCT token.family_id', 'familyId')
      .where('token.user_id = :userId', { userId })
      .getRawMany<{ familyId: string }>();
    if (families.length === 0) return;
    const revokedAt = new Date();
    await this.revokedFamilies
      .createQueryBuilder()
      .insert()
      .values(families.map(({ familyId }) => ({ familyId, revokedAt })))
      .orIgnore()
      .execute();
  }
}
