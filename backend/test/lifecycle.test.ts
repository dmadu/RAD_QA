/**
 * Mocha root hooks: lift Sails once before all tests, lower it after.
 * No database yet; a later task adds the test datastore here.
 */
import sails from 'sails';
import rc from 'sails/accessible/rc';

export const TEST_PORT = 1338;

before(function (done) {
  this.timeout(30000);
  sails.lift({ ...rc('sails'), port: TEST_PORT, log: { level: 'warn' } }, (err) => {
    done(err ?? undefined);
  });
});

after(function (done) {
  sails.lower((err) => {
    done(err ?? undefined);
  });
});
