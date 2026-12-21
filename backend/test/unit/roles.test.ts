import assert from 'node:assert/strict';
import { UserRole, USER_ROLE_VALUES } from '../../api/lib/roles';

describe('UserRole', () => {
  it('contains exactly SUPER_ADMIN and RAD_USER', () => {
    assert.deepEqual(Object.keys(UserRole).sort(), ['RAD_USER', 'SUPER_ADMIN']);
    assert.equal(UserRole.SUPER_ADMIN, 'SUPER_ADMIN');
    assert.equal(UserRole.RAD_USER, 'RAD_USER');
    assert.deepEqual([...USER_ROLE_VALUES].sort(), ['RAD_USER', 'SUPER_ADMIN']);
    assert.ok(Object.isFrozen(USER_ROLE_VALUES));
  });
});
