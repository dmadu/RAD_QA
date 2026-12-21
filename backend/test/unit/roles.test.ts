import assert from 'node:assert/strict';
import { UserRole } from '../../api/lib/roles';

describe('UserRole', () => {
  it('defines RAD_USER and SUPER_ADMIN with matching string values', () => {
    assert.equal(UserRole.RAD_USER, 'RAD_USER');
    assert.equal(UserRole.SUPER_ADMIN, 'SUPER_ADMIN');
  });

  it('has unique role values', () => {
    const values: string[] = Object.values(UserRole);
    assert.equal(new Set(values).size, values.length);
  });
});
