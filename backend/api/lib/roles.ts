/** User roles. SUPER_ADMIN is assigned only by manual SQL UPDATE. */
export const UserRole = {
  SUPER_ADMIN: 'SUPER_ADMIN',
  RAD_USER: 'RAD_USER',
} as const;

export type UserRole = (typeof UserRole)[keyof typeof UserRole];

/** Readonly list of role values, used for isIn validation. */
export const USER_ROLE_VALUES: readonly UserRole[] = Object.freeze([
  UserRole.SUPER_ADMIN,
  UserRole.RAD_USER,
]);
