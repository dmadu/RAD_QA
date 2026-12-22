/**
 * news-cron hook
 *
 * Schedules the ingest-news helper once per day using node-cron. Expression
 * and timezone come from sails.config.custom.newsCron (env-driven via
 * config/custom.js; default 02:00 Australia/Sydney). Disabled in the test
 * environment unless NEWS_CRON_ENABLED is explicitly true. The task is stopped
 * when Sails lowers.
 */
import * as cron from 'node-cron';
import {
  isNewsCronEnabled,
  startNewsCron,
  type CronScheduler,
  type NewsCronConfig,
  type NewsCronHandle,
  type NewsCronLogger,
} from '../../lib/news-cron';

interface NewsCronSailsApp {
  config: {
    environment: string;
    custom: {
      newsCron: NewsCronConfig;
    };
  };
  log: NewsCronLogger;
  helpers: {
    ingestNews: () => PromiseLike<unknown>;
  };
  on(event: string, listener: () => void): unknown;
}

interface NewsCronHook {
  initialize(done: (err?: Error) => void): void;
}

const nodeCronScheduler: CronScheduler = {
  validate: (expression) => cron.validate(expression),
  schedule: (expression, job, options) => cron.schedule(expression, job, options),
};

function defineNewsCronHook(sails: NewsCronSailsApp): NewsCronHook {
  let handle: NewsCronHandle | undefined;

  return {
    initialize(done: (err?: Error) => void): void {
      const config = sails.config.custom.newsCron;

      try {
        handle = startNewsCron(
          {
            enabled: isNewsCronEnabled(config, sails.config.environment),
            schedule: config.schedule,
            timezone: config.timezone,
          },
          {
            scheduler: nodeCronScheduler,
            // Resolved lazily at tick time so helpers are always loaded.
            ingest: () => sails.helpers.ingestNews(),
            log: sails.log,
          },
        );
      } catch (err) {
        done(err instanceof Error ? err : new Error(String(err)));
        return;
      }

      sails.on('lower', () => {
        if (handle) {
          handle.stop();
          handle = undefined;
        }
      });

      done();
    },
  };
}

export = defineNewsCronHook;
