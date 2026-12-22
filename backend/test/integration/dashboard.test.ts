import assert from 'node:assert';
import request from 'supertest';
import { signTestToken } from '../support/entra-jwt';
import { getSails } from '../support/sails-app';

interface ErrorBody {
  error: { code: string; message: string };
}

interface NewsRow {
  id: number;
  title: string;
  description: string;
  published_date: string;
}

interface ToolRow {
  id: number;
  name: string;
  icon: string;
  link: string;
}

const SEED_USER = {
  id: 'dashboard-seed-user-oid',
  name: 'Seed Admin',
  email: 'seed.admin@uts.edu.au',
  role: 'SUPER_ADMIN',
};

const CALLER = {
  oid: 'dashboard-caller-oid',
  name: 'Dash Board',
  email: 'dash.board@uts.edu.au',
};

function assertUnauthenticated(body: ErrorBody): void {
  assert.ok(body.error, 'error body present');
  assert.strictEqual(body.error.code, 'UNAUTHENTICATED');
  assert.strictEqual(typeof body.error.message, 'string');
}

describe('GET /api/dashboard', () => {
  const app = () => getSails().hooks.http.app;
  const models = () => getSails().models;

  beforeEach(async () => {
    await models().news.destroy({});
    await models().tools.destroy({});
    await models().user.destroy({ id: CALLER.oid });
    const existing = await models().user.findOne({ id: SEED_USER.id });
    if (!existing) {
      await models().user.create(SEED_USER);
    }
  });

  after(async () => {
    await models().news.destroy({});
    await models().tools.destroy({});
    await models().user.destroy({ id: [CALLER.oid, SEED_USER.id] });
  });

  it('returns 401 without an Authorization header', async () => {
    const res = await request(app()).get('/api/dashboard');
    assert.strictEqual(res.status, 401);
    assertUnauthenticated(res.body as ErrorBody);
  });

  it('returns 401 with an invalid token', async () => {
    const res = await request(app())
      .get('/api/dashboard')
      .set('Authorization', 'Bearer not-a-valid-jwt');
    assert.strictEqual(res.status, 401);
    assertUnauthenticated(res.body as ErrorBody);
  });

  it('returns 401 with an expired token', async () => {
    const past = Math.floor(Date.now() / 1000) - 3600;
    const token = await signTestToken({ ...CALLER, iat: past - 3600, nbf: past - 3600, exp: past });
    const res = await request(app())
      .get('/api/dashboard')
      .set('Authorization', `Bearer ${token}`);
    assert.strictEqual(res.status, 401);
    assertUnauthenticated(res.body as ErrorBody);
  });

  it('returns 200 with user, news and tools and upserts the user', async () => {
    const token = await signTestToken(CALLER);
    const res = await request(app())
      .get('/api/dashboard')
      .set('Authorization', `Bearer ${token}`);

    assert.strictEqual(res.status, 200);
    assert.ok(res.body.user);
    assert.ok(Array.isArray(res.body.news));
    assert.ok(Array.isArray(res.body.tools));
    assert.strictEqual(res.body.user.id, CALLER.oid);
    assert.strictEqual(res.body.user.name, CALLER.name);
    assert.strictEqual(res.body.user.email, CALLER.email);

    const stored = await models().user.findOne({ id: CALLER.oid });
    assert.ok(stored, 'user exists in DB after the call');
    assert.strictEqual(stored.email, CALLER.email);
  });

  it('returns exactly 10 news items, newest published_date first', async () => {
    const base = Date.UTC(2024, 0, 1);
    const rows = Array.from({ length: 12 }, (_, i) => ({
      title: `News ${i}`,
      description: `Description ${i}`,
      published_date: new Date(base + i * 86_400_000).toISOString(),
      created_date: new Date().toISOString(),
    }));
    await models().news.createEach(rows);

    const token = await signTestToken(CALLER);
    const res = await request(app())
      .get('/api/dashboard')
      .set('Authorization', `Bearer ${token}`);

    assert.strictEqual(res.status, 200);
    const news = res.body.news as NewsRow[];
    assert.strictEqual(news.length, 10);
    assert.strictEqual(news[0].title, 'News 11');
    assert.strictEqual(news[9].title, 'News 2');
    const titles = news.map((n) => n.title);
    assert.ok(!titles.includes('News 0'), 'oldest item excluded');
    assert.ok(!titles.includes('News 1'), 'second oldest item excluded');
    for (let i = 1; i < news.length; i += 1) {
      assert.ok(
        new Date(news[i - 1].published_date).getTime() >= new Date(news[i].published_date).getTime(),
        'news ordered by published_date DESC',
      );
    }
  });

  it('returns tools in ascending name order with snake_case fields', async () => {
    const now = new Date().toISOString();
    const audit = {
      created_by: SEED_USER.id,
      updated_by: SEED_USER.id,
      created_date: now,
      updated_date: now,
    };
    await models().tools.createEach([
      { name: 'Zeta', icon: 'https://example.com/zeta.png', link: 'https://zeta.example.com', ...audit },
      { name: 'Alpha', icon: 'https://example.com/alpha.png', link: 'https://alpha.example.com', ...audit },
      { name: 'Mid', icon: 'https://example.com/mid.png', link: 'https://mid.example.com', ...audit },
    ]);

    const token = await signTestToken(CALLER);
    const res = await request(app())
      .get('/api/dashboard')
      .set('Authorization', `Bearer ${token}`);

    assert.strictEqual(res.status, 200);
    const tools = res.body.tools as ToolRow[];
    assert.deepStrictEqual(
      tools.map((t) => t.name),
      ['Alpha', 'Mid', 'Zeta'],
    );
    const first = res.body.tools[0] as Record<string, unknown>;
    for (const key of ['id', 'name', 'icon', 'link', 'created_by', 'created_date', 'updated_by', 'updated_date']) {
      assert.ok(key in first, `tool has ${key}`);
    }
    assert.strictEqual(first.link, 'https://alpha.example.com');
    assert.strictEqual(first.icon, 'https://example.com/alpha.png');
  });
});
