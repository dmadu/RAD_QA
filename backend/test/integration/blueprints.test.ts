import assert from 'node:assert/strict';
import request from 'supertest';

const IDENTITIES = ['user', 'newssource', 'news', 'tools', 'knowledgebase'];

describe('Blueprints are disabled', () => {
  for (const identity of IDENTITIES) {
    const probes: Array<['get' | 'post', string]> = [
      ['get', `/${identity}`],
      ['get', `/${identity}/1`],
      ['post', `/${identity}`],
      ['get', `/${identity}/find`],
      ['get', `/${identity}/create`],
      ['get', `/api/${identity}`],
    ];
    for (const [verb, path] of probes) {
      it(`${verb.toUpperCase()} ${path} returns JSON 404`, async () => {
        const res = await request(sails.hooks.http.app)[verb](path);
        assert.equal(res.status, 404);
        assert.match(String(res.headers['content-type']), /json/);
      });
    }
  }
});
