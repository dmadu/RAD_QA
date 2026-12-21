/**
 * Global model settings.
 * Schema comes from db/schema.sql, so migrate is 'safe'; tests use 'drop'.
 */

const { custom } = require('./custom');

module.exports.models = {
  datastore: 'default',
  migrate: custom.isTest ? 'drop' : 'safe',
  schema: true,
  attributes: {
    createdAt: false,
    updatedAt: false,
    id: { type: 'number', autoIncrement: true },
  },
  dataEncryptionKeys: {},
  cascadeOnDestroy: false,
};
