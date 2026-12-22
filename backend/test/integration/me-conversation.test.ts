import assert from 'node:assert';
import supertest from 'supertest';
import { signEntraToken } from '../support/entra-jwt';

interface ErrorBody {
  error: { code: string; message: string; details?: Record<string, unknown> };
}

interface UserRecord {
  id: string;
  name: string;
  email: string;
  role: string;
  conversation_id: string | null;
}

const CALLER_OID = '11111111-aaaa-4bbb-8ccc-000000000001';
const OTHER_OID = '22222222-aaaa-4bbb-8ccc-000000000002';
const NEW_OID = '33333333-aaaa-4bbb-8ccc-000000000003';
const OTHER_CONVERSATION = 'other-user-conversation';

function app(): ReturnType<typeof supertest> {
  return supertest(sails.hooks.http.app);
}

async function tokenFor(oid: string): Promise<string> {
  return signEntraToken({
    oid,
    name: `User ${oid.slice(-4)}`,
    preferred_username: `user-${oid.slice(-4)}@uts.edu.au`,
  });
}

async function findUser(id: string): Promise<UserRecord | undefined> {
  return (await User.findOne({ id })) as UserRecord | undefined;
}

describe('PUT /api/me/conversation', () => {
  beforeEach(async () => {
    await User.destroy({ id: [CALLER_OID, OTHER_OID, NEW_OID] });
    await User.createEach([
      {
        id: CALLER_OID,
        name: 'Caller',
        email: 'caller@uts.edu.au',
        conversation_id: 'initial-conversation',
      },
      {
        id: OTHER_OID,
        name: 'Other',
        email: 'other@uts.edu.au',
        conversation_id: OTHER_CONVERSATION,
      },
    ]);
  });

  after(async () => {
    await User.destroy({ id: [CALLER_OID, OTHER_OID, NEW_OID] });
  });

  describe('401', () => {
    it('rejects a request without an Authorization header', async () => {
      const res = await app()
        .put('/api/me/conversation')
        .send({ conversationId: 'abc' })
        .expect(401);
      assert.strictEqual((res.body as ErrorBody).error.code, 'UNAUTHENTICATED');
      const caller = await findUser(CALLER_OID);
      assert.strictEqual(caller?.conversation_id, 'initial-conversation');
    });

    it('rejects an invalid token', async () => {
      const res = await app()
        .put('/api/me/conversation')
        .set('Authorization', 'Bearer not-a-real-token')
        .send({ conversationId: 'abc' })
        .expect(401);
      assert.strictEqual((res.body as ErrorBody).error.code, 'UNAUTHENTICATED');
      const caller = await findUser(CALLER_OID);
      assert.strictEqual(caller?.conversation_id, 'initial-conversation');
    });

    it('rejects a token with a tampered signature', async () => {
      const token = await tokenFor(CALLER_OID);
      const parts = token.split('.');
      const sig = parts[2] ?? '';
      const flipped = (sig.startsWith('A') ? 'B' : 'A') + sig.slice(1);
      const res = await app()
        .put('/api/me/conversation')
        .set('Authorization', `Bearer ${parts[0]}.${parts[1]}.${flipped}`)
        .send({ conversationId: 'abc' })
        .expect(401);
      assert.strictEqual((res.body as ErrorBody).error.code, 'UNAUTHENTICATED');
      const caller = await findUser(CALLER_OID);
      assert.strictEqual(caller?.conversation_id, 'initial-conversation');
    });
  });

  describe('400', () => {
    const cases: Array<[string, Record<string, unknown>]> = [
      ['missing conversationId', {}],
      ['non-string conversationId', { conversationId: { nested: true } }],
      ['over-length conversationId', { conversationId: 'x'.repeat(256) }],
    ];

    for (const [label, body] of cases) {
      it(`rejects ${label}`, async () => {
        const res = await app()
          .put('/api/me/conversation')
          .set('Authorization', `Bearer ${await tokenFor(CALLER_OID)}`)
          .send(body)
          .expect(400);
        assert.strictEqual((res.body as ErrorBody).error.code, 'VALIDATION_ERROR');
        const caller = await findUser(CALLER_OID);
        assert.strictEqual(caller?.conversation_id, 'initial-conversation');
      });
    }
  });

  describe('success', () => {
    it('updates the existing caller and returns the user', async () => {
      const res = await app()
        .put('/api/me/conversation')
        .set('Authorization', `Bearer ${await tokenFor(CALLER_OID)}`)
        .send({ conversationId: 'conv-123' })
        .expect(200);
      const body = res.body as UserRecord;
      assert.strictEqual(body.id, CALLER_OID);
      assert.strictEqual(body.conversation_id, 'conv-123');
      const caller = await findUser(CALLER_OID);
      assert.strictEqual(caller?.conversation_id, 'conv-123');
    });

    it('provisions a first-time caller and then updates them', async () => {
      assert.strictEqual(await findUser(NEW_OID), undefined);
      const res = await app()
        .put('/api/me/conversation')
        .set('Authorization', `Bearer ${await tokenFor(NEW_OID)}`)
        .send({ conversationId: 'first-conv' })
        .expect(200);
      const body = res.body as UserRecord;
      assert.strictEqual(body.id, NEW_OID);
      assert.strictEqual(body.conversation_id, 'first-conv');
      const created = await findUser(NEW_OID);
      assert.strictEqual(created?.conversation_id, 'first-conv');
    });

    it('overwrites a previously stored conversation id', async () => {
      const token = await tokenFor(CALLER_OID);
      await app()
        .put('/api/me/conversation')
        .set('Authorization', `Bearer ${token}`)
        .send({ conversationId: 'first' })
        .expect(200);
      const res = await app()
        .put('/api/me/conversation')
        .set('Authorization', `Bearer ${token}`)
        .send({ conversationId: 'second' })
        .expect(200);
      assert.strictEqual((res.body as UserRecord).conversation_id, 'second');
      const caller = await findUser(CALLER_OID);
      assert.strictEqual(caller?.conversation_id, 'second');
    });

    it('accepts a 255-character conversation id', async () => {
      const value = 'c'.repeat(255);
      const res = await app()
        .put('/api/me/conversation')
        .set('Authorization', `Bearer ${await tokenFor(CALLER_OID)}`)
        .send({ conversationId: value })
        .expect(200);
      assert.strictEqual((res.body as UserRecord).conversation_id, value);
    });
  });

  describe('isolation', () => {
    it('ignores id/userId in the body and only updates the caller', async () => {
      const res = await app()
        .put('/api/me/conversation')
        .set('Authorization', `Bearer ${await tokenFor(CALLER_OID)}`)
        .send({ conversationId: 'mine', id: OTHER_OID, userId: OTHER_OID })
        .expect(200);
      assert.strictEqual((res.body as UserRecord).id, CALLER_OID);
      const other = await findUser(OTHER_OID);
      assert.strictEqual(other?.conversation_id, OTHER_CONVERSATION);
      const caller = await findUser(CALLER_OID);
      assert.strictEqual(caller?.conversation_id, 'mine');
    });
  });
});
