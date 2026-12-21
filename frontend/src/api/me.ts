import { apiGet } from './client';

/** Mirrors backend/api/lib/roles.ts */
export const USER_ROLES = ['RAD_USER', 'SUPER_ADMIN'] as const;
export type UserRole = (typeof USER_ROLES)[number];

export interface Me {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  conversation_id: string | null;
}

export function getMe(): Promise<Me> {
  return apiGet<Me>('/me');
}
