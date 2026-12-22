import assert from 'node:assert';
import request from 'supertest';
import { SignJWT, generateKeyPair } from 'jose';
import { signTestToken } from '../support/entra-jwt';

interface ErrorBody {
  error: { code: string; message: string; details?: object };
}

interface NewsBody {
  id: number;
  title: string;
  description: string;
  published_date: string;
}

interface NewsRecord {
  id: number;
  title: string;
  description: string;
  published_date: Date | string;
}

const RAD_USER_OID = 'news-test-rad-user-oid';

function app(): Parameters<typeof request>[0] {
  return sails.hooks.http.app as Parameters<typeof request>[0];
}

async function radUserToken(): Promise<string> {
  return signTestToken({
    oid: RAD_USER_OID,
    name: 'News Test User',
    email: 'news.test.user@uts.edu.au',
  });
}

async function wronglySignedToken(): Promise<string> {
  const { privateKey } = await generateKeyPair('RS256');
  const entra = sails.config.custom.entra as {
    issuer?: string;
    audience?: string;
    scope?: string;
  };
  const jwt = new SignJWT({
    oid: RAD_USER_OID,
    name: 'Intruder',
    scp: entra.scope ?? 'access_as_user',
  })
    .setProtectedHeader({ alg: 'RS256', kid: 'not-a-trusted-key' })
    .setIssuedAt()
    .setExpirationTime('10m');
  if (entra.issuer) {
    jwt.setIssuer(entra.issuer);
  }
  if (entra.audience) {
    jwt.setAudience(entra.audience);
  }
  return jwt.sign(privateKey);
}

describe('News endpoints', () => {
  beforeEach(async () => {
    await News.destroy({});
  });

  afterEach(async () => {
    await News.destroy({});
  });

  after(async () => {
    await User.destroy({ id: RAD_USER_OID });
  });

  describe('GET /api/news', () => {
    it('returns a bare array ordered by published_date DESC', async () => {
      await News.createEach([
        {
          title: 'Middle',
          description: 'middle item',
          published_date: new Date('2024-03-15T10:00:00.000Z'),
          created_date: new Date(),
        },
        {
          title: 'Oldest',
          description: 'oldest item',
          published_date: new Date('2024-01-01T10:00:00.000Z'),
          created_date: new Date(),
        },
        {
          title: 'Newest',
          description: 'newest item',
          published_date: new Date('2024-06-30T10:00:00.000Z'),
          created_date: new Date(),
        },
      ]);

      const res = await request(app())
        .get('/api/news')
        .set('Authorization', `Bearer ${await radUserToken()}`);

      assert.strictEqual(res.status, 200);
      assert.ok(Array.isArray(res.body), 'response body should be a bare array');
      const body = res.body as NewsBody[];
      assert.strictEqual(body.length, 3);
      assert.deepStrictEqual(
        body.map((n) => n.title),
        ['Newest', 'Middle', 'Oldest'],
      );
      for (let i = 1; i < body.length; i += 1) {
        assert.ok(
          Date.parse(body[i - 1].published_date) >= Date.parse(body[i].published_date),
          'items should be in descending published_date order',
        );
      }
    });

    it('returns 200 and [] when there are no news rows', async () => {
      const res = await request(app())
        .get('/api/news')
        .set('Authorization', `Bearer ${await radUserToken()}`);

      assert.strictEqual(res.status, 200);
      assert.deepStrictEqual(res.body, []);
    });

    it('returns 401 UNAUTHENTICATED without an Authorization header', async () => {
      const res = await request(app()).get('/api/news');
      assert.strictEqual(res.status, 401);
      assert.strictEqual((res.body as ErrorBody).error.code, 'UNAUTHENTICATED');
    });

    it('returns 401 UNAUTHENTICATED with a malformed token', async () => {
      const res = await request(app())
        .get('/api/news')
        .set('Authorization', 'Bearer not-a-jwt');
      assert.strictEqual(res.status, 401);
      assert.strictEqual((res.body as ErrorBody).error.code, 'UNAUTHENTICATED');
    });

    it('returns 401 UNAUTHENTICATED with an incorrectly signed token', async () => {
      const res = await request(app())
        .get('/api/news')
        .set('Authorization', `Bearer ${await wronglySignedToken()}`);
      assert.strictEqual(res.status, 401);
      assert.strictEqual((res.body as ErrorBody).error.code, 'UNAUTHENTICATED');
    });
  });

  describe('GET /api/news/:id', () => {
    it('returns 200 with the matching news item for a RAD_USER', async () => {
      const created = (await News.create({
        title: 'Detail title',
        description: 'Detail description',
        published_date: new Date('2024-05-01T08:30:00.000Z'),
        created_date: new Date(),
      }).fetch()) as NewsRecord;

      const res = await request(app())
        .get(`/api/news/${created.id}`)
        .set('Authorization', `Bearer ${await radUserToken()}`);

      assert.strictEqual(res.status, 200);
      const body = res.body as NewsBody;
      assert.strictEqual(body.id, created.id);
      assert.strictEqual(body.title, 'Detail title');
      assert.strictEqual(body.description, 'Detail description');
      assert.strictEqual(
        Date.parse(body.published_date),
        Date.parse('2024-05-01T08:30:00.000Z'),
      );
    });

    it('returns 404 NOT_FOUND for a non-existent id', async () => {
      const res = await request(app())
        .get('/api/news/999999')
        .set('Authorization', `Bearer ${await radUserToken()}`);

      assert.strictEqual(res.status, 404);
      const body = res.body as ErrorBody;
      assert.strictEqual(body.error.code, 'NOT_FOUND');
      assert.strictEqual(typeof body.error.message, 'string');
    });

    it('returns 400 VALIDATION_ERROR for a non-numeric id', async () => {
      const res = await request(app())
        .get('/api/news/abc')
        .set('Authorization', `Bearer ${await radUserToken()}`);

      assert.strictEqual(res.status, 400);
      assert.strictEqual((res.body as ErrorBody).error.code, 'VALIDATION_ERROR');
    });

    it('returns 401 UNAUTHENTICATED without an Authorization header', async () => {
      const res = await request(app()).get('/api/news/1');
      assert.strictEqual(res.status, 401);
      assert.strictEqual((res.body as ErrorBody).error.code, 'UNAUTHENTICATED');
    });

    it('returns 401 UNAUTHENTICATED with a malformed token', async () => {
      const res = await request(app())
        .get('/api/news/1')
        .set('Authorization', 'Bearer not-a-jwt');
      assert.strictEqual(res.status, 401);
      assert.strictEqual((res.body as ErrorBody).error.code, 'UNAUTHENTICATED');
    });

    it('returns 401 UNAUTHENTICATED with an incorrectly signed token', async () => {
      const res = await request(app())
        .get('/api/news/1')
        .set('Authorization', `Bearer ${await wronglySignedToken()}`);
      assert.strictEqual(res.status, 401);
      assert.strictEqual((res.body as ErrorBody).error.code, 'UNAUTHENTICATED');
    });
  });
});
