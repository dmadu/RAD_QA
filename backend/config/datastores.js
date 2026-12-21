/**
 * Datastores: default uses PostgreSQL via sails-postgresql.
 * The URL comes from config/custom.js (env DATABASE_URL).
 */

const { custom } = require('./custom');

module.exports.datastores = {
  default: {
    adapter: 'sails-postgresql',
    url: custom.databaseUrl,
  },
};
