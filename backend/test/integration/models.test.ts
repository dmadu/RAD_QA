import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { getModel, getSailsApp } from '../support/sails-app';

const MODEL_IDENTITIES = ['user', 'newssource', 'news', 'tools', 'knowledgebase'];

describe('Waterline PostgreSQL datastore', () => {
  it('registers all application models', () => {
    const models = getSailsApp().models;
    for (const identity of MODEL_IDENTITIES) {
      assert.ok(models[identity], `model "${identity}" should be registered`);
    }
  });

  it('persists a record and retrieves it again (create-and-retrieve round trip)', async () => {
    const User = getModel('user');
    const id = randomUUID();
    const values = {
      id,
      name: `Round Trip ${id}`,
      email: `round.trip.${id}@uts.edu.au`,
    };

    const created = await User.create(values).fetch();
    assert.equal(created.id, id);

    const found = await User.findOne({ id });
    assert.ok(found, 'record should be retrievable');
    assert.equal(found.id, values.id);
    assert.equal(found.name, values.name);
    assert.equal(found.email, values.email);
  });
});
