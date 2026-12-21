/**
 * Entry point. Compiled to dist/app.js and run with `node dist/app.js`.
 * Sails resolves api/ and config/ relative to the working directory.
 */
import sails from 'sails';
import rc from 'sails/accessible/rc';

process.chdir(__dirname);

sails.lift(rc('sails'), (err) => {
  if (err) {
    sails.log.error('Failed to lift Sails app.');
    process.exitCode = 1;
  }
});
