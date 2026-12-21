import assert from 'node:assert/strict';
import { UserRole } from '../../api/lib/roles';

const VALIDATION_CODES = ['E_INVALID_NEW_RECORD', 'E_INVALID_VALUES_TO_SET'];

function isValidationError(err: unknown): boolean {
  const code = (err as { code?: unknown }).code;
  return typeof code === 'string' && VALIDATION_CODES.includes(code);
}

let seq = 0;
function uid(prefix: string): string {
  seq += 1;
  return `${prefix}-${Date.now()}-${seq}`;
}

describe('Waterline models (PostgreSQL)', () => {
  it('creates and reads a User with snake_case fields and default role', async () => {
    const id = uid('oid');
    await sails.models.user.create({ id, name: 'Test User', email: 't@uts.edu.au' }).fetch();
    const found = await sails.models.user.findOne({ id });
    assert.ok(found);
    assert.equal(found.id, id);
    assert.equal(found.name, 'Test User');
    assert.equal(found.role, UserRole.RAD_USER);
    assert.equal(found.conversation_id, null);
  });

  it('rejects creating a User with an invalid role', async () => {
    await assert.rejects(async () => {
      await sails.models.user
        .create({ id: uid('oid'), role: 'HACKER' as UserRole })
        .fetch();
    }, isValidationError);
  });

  it('rejects updating a User to an invalid role', async () => {
    const id = uid('oid');
    await sails.models.user.create({ id }).fetch();
    await assert.rejects(async () => {
      await sails.models.user.updateOne({ id }).set({ role: 'ROOT' as UserRole });
    }, isValidationError);
  });

  it('creates and reads a NewsSource with audit fields', async () => {
    const userId = uid('oid');
    await sails.models.user.create({ id: userId }).fetch();
    const now = new Date();
    const feed = `https://example.com/${uid('feed')}.xml`;
    const created = await sails.models.newssource
      .create({ rss_feed: feed, created_by: userId, created_date: now, updated_by: userId, updated_date: now })
      .fetch();
    const found = await sails.models.newssource.findOne({ id: created.id });
    assert.ok(found);
    assert.equal(found.rss_feed, feed);
    assert.equal(found.created_by, userId);
    assert.equal(found.updated_by, userId);
    assert.equal(new Date(found.created_date ?? 0).getTime(), now.getTime());
  });

  it('rejects a NewsSource with a non-URL rss_feed', async () => {
    await assert.rejects(async () => {
      await sails.models.newssource.create({ rss_feed: 'not a url' }).fetch();
    }, isValidationError);
  });

  it('defaults KnowledgeBase.is_chat to false and accepts a null rss_feed', async () => {
    const created = await sails.models.knowledgebase.create({ name: 'KB', rss_feed: null }).fetch();
    const found = await sails.models.knowledgebase.findOne({ id: created.id });
    assert.ok(found);
    assert.equal(found.is_chat, false);
    assert.equal(found.rss_feed, null);
  });

  it('creates News and Tools records', async () => {
    const published = new Date('2024-01-01T00:00:00Z');
    const news = await sails.models.news
      .create({ title: uid('title'), description: 'Body', published_date: published })
      .fetch();
    assert.equal(new Date(news.published_date).getTime(), published.getTime());
    const tool = await sails.models.tools
      .create({ name: 'Tool', icon: 'https://example.com/i.png', link: 'https://example.com' })
      .fetch();
    assert.equal(tool.link, 'https://example.com');
  });
});
