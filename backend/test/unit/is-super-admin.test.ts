import { strict as assert } from 'node:assert';
import isSuperAdmin = require('../../api/policies/is-super-admin');
import { UserRole } from '../../api/lib/roles';

interface StoredUser {
  id: string;
  role: string;
  name: string;
  email: string;
  [attribute: string]: unknown;
}

interface UserModelLike {
  findOne(criteria: { id: string }): PromiseLike<StoredUser | undefined | null>;
}

interface FakeRequest {
  identity?: { oid?: string };
  currentUser?: StoredUser;
  body?: Record<string, unknown>;
  query?: Record<string, unknown>;
  headers?: Record<string, string>;
}

interface CallLog {
  unauthorized: number;
  forbidden: number;
  proceed: number;
}

const globalRef = globalThis as unknown as { User?: UserModelLike };

const SUPER_ADMIN_OID = '00000000-0000-0000-0000-00000000aaaa';
const RAD_USER_OID = '00000000-0000-0000-0000-00000000bbbb';
const UNKNOWN_OID = '00000000-0000-0000-0000-00000000cccc';

const users: Record<string, StoredUser> = {
  [SUPER_ADMIN_OID]: {
    id: SUPER_ADMIN_OID,
    role: UserRole.SUPER_ADMIN,
    name: 'Super Admin',
    email: 'admin@example.edu.au',
  },
  [RAD_USER_OID]: {
    id: RAD_USER_OID,
    role: UserRole.RAD_USER,
    name: 'Rad User',
    email: 'user@example.edu.au',
  },
};

function createHarness(): {
  calls: CallLog;
  res: { unauthorized(message?: string): string; forbidden(message?: string): string };
  proceed: () => string;
} {
  const calls: CallLog = { unauthorized: 0, forbidden: 0, proceed: 0 };
  return {
    calls,
    res: {
      unauthorized(): string {
        calls.unauthorized += 1;
        return 'unauthorized';
      },
      forbidden(): string {
        calls.forbidden += 1;
        return 'forbidden';
      },
    },
    proceed(): string {
      calls.proceed += 1;
      return 'proceed';
    },
  };
}

describe('policies/is-super-admin', () => {
  let originalUser: UserModelLike | undefined;
  const lookedUp: string[] = [];

  before(() => {
    originalUser = globalRef.User;
  });

  beforeEach(() => {
    lookedUp.length = 0;
    globalRef.User = {
      findOne(criteria: { id: string }): Promise<StoredUser | undefined> {
        lookedUp.push(criteria.id);
        return Promise.resolve(users[criteria.id]);
      },
    };
  });

  after(() => {
    globalRef.User = originalUser;
  });

  it('calls proceed and sets req.currentUser for a SUPER_ADMIN', async () => {
    const { calls, res, proceed } = createHarness();
    const req: FakeRequest = { identity: { oid: SUPER_ADMIN_OID } };

    const result = await isSuperAdmin(req, res, proceed);

    assert.equal(result, 'proceed');
    assert.equal(calls.proceed, 1);
    assert.equal(calls.forbidden, 0);
    assert.equal(calls.unauthorized, 0);
    assert.deepEqual(lookedUp, [SUPER_ADMIN_OID]);
    assert.ok(req.currentUser);
    assert.equal(req.currentUser.id, SUPER_ADMIN_OID);
    assert.equal(req.currentUser.role, UserRole.SUPER_ADMIN);
  });

  it('forbids a RAD_USER and does not proceed', async () => {
    const { calls, res, proceed } = createHarness();
    const req: FakeRequest = { identity: { oid: RAD_USER_OID } };

    const result = await isSuperAdmin(req, res, proceed);

    assert.equal(result, 'forbidden');
    assert.equal(calls.forbidden, 1);
    assert.equal(calls.proceed, 0);
    assert.equal(req.currentUser, undefined);
  });

  it('forbids an unknown oid without creating the user', async () => {
    const { calls, res, proceed } = createHarness();
    const req: FakeRequest = { identity: { oid: UNKNOWN_OID } };

    const result = await isSuperAdmin(req, res, proceed);

    assert.equal(result, 'forbidden');
    assert.equal(calls.forbidden, 1);
    assert.equal(calls.proceed, 0);
    assert.equal(users[UNKNOWN_OID], undefined);
  });

  it('returns unauthorized when req.identity is missing', async () => {
    const { calls, res, proceed } = createHarness();
    const req: FakeRequest = {};

    const result = await isSuperAdmin(req, res, proceed);

    assert.equal(result, 'unauthorized');
    assert.equal(calls.unauthorized, 1);
    assert.equal(calls.proceed, 0);
    assert.deepEqual(lookedUp, []);
  });

  it('returns unauthorized when req.identity.oid is missing', async () => {
    const { calls, res, proceed } = createHarness();
    const req: FakeRequest = { identity: {} };

    const result = await isSuperAdmin(req, res, proceed);

    assert.equal(result, 'unauthorized');
    assert.equal(calls.unauthorized, 1);
    assert.equal(calls.proceed, 0);
  });

  it('ignores a client-supplied SUPER_ADMIN role in body, query and headers', async () => {
    const { calls, res, proceed } = createHarness();
    const req: FakeRequest = {
      identity: { oid: RAD_USER_OID },
      body: { role: UserRole.SUPER_ADMIN },
      query: { role: UserRole.SUPER_ADMIN },
      headers: { 'x-role': UserRole.SUPER_ADMIN, role: UserRole.SUPER_ADMIN },
    };

    const result = await isSuperAdmin(req, res, proceed);

    assert.equal(result, 'forbidden');
    assert.equal(calls.forbidden, 1);
    assert.equal(calls.proceed, 0);
    assert.equal(req.currentUser, undefined);
  });

  it('propagates database errors instead of swallowing them', async () => {
    globalRef.User = {
      findOne(): Promise<StoredUser | undefined> {
        return Promise.reject(new Error('db down'));
      },
    };
    const { calls, res, proceed } = createHarness();
    const req: FakeRequest = { identity: { oid: SUPER_ADMIN_OID } };

    await assert.rejects(() => isSuperAdmin(req, res, proceed), /db down/);
    assert.equal(calls.proceed, 0);
    assert.equal(calls.forbidden, 0);
    assert.equal(calls.unauthorized, 0);
  });
});
