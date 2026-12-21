/**
 * User roles recognised by the RAD application.
 *
 * IMPORTANT: This module mirrors `backend/api/lib/roles.ts`. The string values
 * MUST stay exactly in sync with the backend role enum. When a role is added,
 * renamed or removed on the backend, update this file in the same change.
 *
 * These values are used only to show or hide UI controls. Real authorization
 * is enforced by the backend (is-super-admin policy reading the User record).
 */
export const USER_ROLES = {
  RAD_USER: 'RAD_USER',
  SUPER_ADMIN: 'SUPER_ADMIN',
} as const;

export type UserRole = (typeof USER_ROLES)[keyof typeof USER_ROLES];
