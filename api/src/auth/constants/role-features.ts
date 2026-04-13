import { Role } from '@prisma/client';

export const ROLE_FEATURES: Record<Role, string[]> = {
  [Role.GUEST]: ['FEATURE_GUEST'],
  [Role.USER]: ['FEATURE_GUEST', 'FEATURE_A'],
  [Role.ADMIN]: ['FEATURE_GUEST', 'FEATURE_A', 'FEATURE_B'],
};
