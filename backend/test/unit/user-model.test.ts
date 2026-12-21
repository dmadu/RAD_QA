import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { UserRole } from '../../api/lib/roles';
import { getModel, isRecord } from '../support/sails-app';

function newUserValues(): Record<string, unknown> {
  const id = randomUUID();
  return { id, name: `User ${id}`, email: `user.${id}@uts.edu.au` };
}

describe('User model', () => {
  it('defaults role to RAD_USER when no role is given', async () => {
    const User = getModel('user');
    const values = newUserValues();

    const created = await User.create(values).fetch();
    assert.equal(created.role, UserRole.RAD_USER);

    const found = await User.findOne({ id: values.id });
    assert.ok(found);
    assert.equal(found.role, UserRole.RAD_USER);
  });

  it('rejects a role that is not in UserRole (isIn validation)', async () => {
    const User = getModel('user');
    const values = { ...newUserValues(), role: 'NOT_A_ROLE' };

    await assert.rejects(
      async () => {
        await User.create(values).fetch();
      },
      (err: unknown) => {
        assert.ok(isRecord(err) || err instanceof Error);
        const code = (err as { code?: unknown }).code;
        assert.equal(code, 'E_INVALID_NEW_RECORD');
        return true;
      },
    );

    const found = await User.findOne({ id: values.id });
    assert.equal(found, undefined);
  });
});
