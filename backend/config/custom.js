/**
 * Custom configuration.
 * The ONLY place that reads process.env. Use sails.config.custom.* elsewhere.
 */

const nodeEnv = process.env.NODE_ENV || 'development';

module.exports.custom = {
  /** Current runtime environment name. */
  nodeEnv: nodeEnv,

  /** True when running the mocha suite (NODE_ENV=test). */
  isTest: nodeEnv === 'test',

  /** PostgreSQL connection URL. Never log it. */
  databaseUrl: process.env.DATABASE_URL || 'postgres://localhost:5432/rad',
};
