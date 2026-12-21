import assert from 'node:assert/strict';
import request from 'supertest';
import { getHttpApp, isRecord } from '../support/sails-app';

const MODEL_IDENTITIES = ['user', 'newssource', 'news', 'tools', 'knowledgebase'] as const;

const blueprintPaths = (identity: string): string[] => [
  `/${identity}`,
  `/${identity}/create`,
  `/${identity}/find/1`,
];

describe('Blueprints are disabled', () => {
  for (const identity of MODEL_IDENTITIES) {
    describe(`model "${identity}"`, () => {
      for (const path of blueprintPaths(identity)) {
        it(`GET ${path} returns 404 NOT_FOUND`, async () => {
          const res = await request(getHttpApp()).get(path);

          assert.equal(res.status, 404);
          assert.equal(res.type, 'application/json');
          const body: unknown = res.body;
          assert.ok(isRecord(body), 'expected a JSON error body');
          const error = body.error;
          assert.ok(isRecord(error), 'expected body.error object');
          assert.equal(error.code, 'NOT_FOUND');
        });
      }
    });
  }
});
