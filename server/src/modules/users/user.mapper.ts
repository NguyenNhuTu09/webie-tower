import type { User, UserRole, UserStatus } from './user.entity.js';

export interface UserResponse {
  id: number;
  email: string;
  fullName: string;
  phone: string | null;
  role: UserRole;
  status: UserStatus;
  createdAt: Date;
}

/** Dạng trả ra API: không bao giờ có password_hash. */
export function toUserResponse(user: User): UserResponse {
  return {
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    phone: user.phone,
    role: user.role,
    status: user.status,
    createdAt: user.createdAt,
  };
}
