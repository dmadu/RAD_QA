/**
 * The only file that reads process.env.
 * Other config and code read values via sails.config.custom.
 */
const parsedPort = Number.parseInt(process.env.PORT ?? '', 10);

module.exports.custom = {
  port: Number.isInteger(parsedPort) && parsedPort > 0 ? parsedPort : 1337,
  // Placeholder; wired to the datastore in a later task.
  databaseUrl: process.env.DATABASE_URL ?? '',
};
