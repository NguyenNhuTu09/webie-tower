import { User, UserRole, UserStatus } from '../users/user.entity.js';
import { BuildingStatus } from './building.entity.js';
import { BuildingsPolicy, canViewBuilding } from './buildings.policy.js';

const user = (id: number, role: UserRole) =>
  Object.assign(new User(), { id, role, status: UserStatus.ACTIVE });

describe('BuildingsPolicy', () => {
  const policy = new BuildingsPolicy();
  const admin = user(1, UserRole.ADMIN);
  const manager = user(2, UserRole.MANAGER);
  const otherManager = user(3, UserRole.MANAGER);
  const tenant = user(4, UserRole.USER);
  const building = { managerId: 2 };

  it('lets admins through everything', () => {
    expect(policy.before(admin)).toBe(true);
    expect(policy.before(manager)).toBeUndefined();
  });

  it('lets a manager manage only the building assigned to them', () => {
    expect(policy.manage(manager, building)).toBe(true);
    expect(policy.manage(otherManager, building)).toBe(false);
    expect(policy.manage(tenant, building)).toBe(false);
  });

  it('keeps admin-only actions closed to everyone else', () => {
    expect(policy.administer(manager)).toBe(false);
    expect(policy.manageAny(manager)).toBe(true);
    expect(policy.manageAny(tenant)).toBe(false);
    expect(policy.manageAny(null)).toBe(false);
  });
});

describe('canViewBuilding', () => {
  const inactive = { status: BuildingStatus.INACTIVE, managerId: 2 };

  it('shows active buildings to everyone, guests included', () => {
    expect(canViewBuilding(null, { status: BuildingStatus.ACTIVE, managerId: 2 })).toBe(true);
  });

  it('hides inactive buildings from everyone but admins and their manager', () => {
    expect(canViewBuilding(null, inactive)).toBe(false);
    expect(canViewBuilding(user(4, UserRole.USER), inactive)).toBe(false);
    expect(canViewBuilding(user(3, UserRole.MANAGER), inactive)).toBe(false);
    expect(canViewBuilding(user(2, UserRole.MANAGER), inactive)).toBe(true);
    expect(canViewBuilding(user(1, UserRole.ADMIN), inactive)).toBe(true);
  });
});
