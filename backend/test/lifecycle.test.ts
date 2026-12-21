import { liftTestApp, lowerTestApp } from './support/sails-app';

before(async function () {
  this.timeout(60000);
  await liftTestApp();
});

after(async function () {
  this.timeout(30000);
  await lowerTestApp();
});
