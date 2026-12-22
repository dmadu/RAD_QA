export type UserRole = 'RAD_USER' | 'SUPER_ADMIN';

export interface ApiUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  conversation_id: string | null;
}

export const RAD_USER: ApiUser = {
  id: '00000000-0000-0000-0000-000000000001',
  name: 'Rad User',
  email: 'rad.user@uts.edu.au',
  role: 'RAD_USER',
  conversation_id: null,
};

export const SUPER_ADMIN: ApiUser = {
  id: '00000000-0000-0000-0000-000000000002',
  name: 'Super Admin',
  email: 'super.admin@uts.edu.au',
  role: 'SUPER_ADMIN',
  conversation_id: null,
};

export const USERS: readonly ApiUser[] = [RAD_USER, SUPER_ADMIN];
