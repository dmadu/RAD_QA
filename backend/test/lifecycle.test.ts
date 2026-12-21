import sailsApp = require('sails');

// Lifts Sails once for the whole suite against the test PostgreSQL database
// (DATABASE_URL via config/custom.js) with migrate 'drop'.
before(function (done) {
  this.timeout(60000);
  sailsApp.lift(
    {
      port: 0,
      log: { level: 'warn' },
      hooks: { grunt: false },
      models: { migrate: 'drop' },
    },
    (err) => done(err ?? undefined),
  );
});

after(function (done) {
  this.timeout(30000);
  sailsApp.lower((err) => done(err ?? undefined));
});
