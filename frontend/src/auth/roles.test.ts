import { describe, expect, it } from 'vitest';
import { USER_ROLES } from './roles';

describe('USER_ROLES', () => {
  it('exposes exactly RAD_USER and SUPER_ADMIN with matching string values', () => {
    expect(Object.keys(USER_ROLES).sort()).toEqual(['RAD_USER', 'SUPER_ADMIN']);
    expect(USER_ROLES.RAD_USER).toBe('RAD_USER');
    expect(USER_ROLES.SUPER_ADMIN).toBe('SUPER_ADMIN');
  });
});
