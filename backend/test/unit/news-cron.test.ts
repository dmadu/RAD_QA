import { strict as assert } from 'node:assert';
import * as path from 'node:path';
import {
  DEFAULT_NEWS_CRON_SCHEDULE,
  DEFAULT_NEWS_CRON_TIMEZONE,
  isNewsCronEnabled,
  startNewsCron,
  type CronScheduleOptions,
  type CronScheduler,
  type NewsCronConfig,
  type NewsCronLogger,
} from '../../api/lib/news-cron';

interface ScheduleCall {
  expression: string;
  job: () => void;
  options: CronScheduleOptions;
}

function createStubScheduler(valid = true): {
  scheduler: CronScheduler;
  calls: ScheduleCall[];
  stopCount: () => number;
} {
  const calls: ScheduleCall[] = [];
  let stops = 0;
  const scheduler: CronScheduler = {
    validate: () => valid,
    schedule(expression, job, options) {
      calls.push({ expression, job, options });
      return {
        stop: () => {
          stops += 1;
        },
      };
    },
  };
  return { scheduler, calls, stopCount: () => stops };
}

function createStubLogger(): { log: NewsCronLogger; infos: unknown[][]; errors: unknown[][] } {
  const infos: unknown[][] = [];
  const errors: unknown[][] = [];
  return {
    log: {
      info: (...args: unknown[]) => {
        infos.push(args);
      },
      error: (...args: unknown[]) => {
        errors.push(args);
      },
    },
    infos,
    errors,
  };
}

function flush(): Promise<void> {
  return new Promise<void>((resolve) => setImmediate(resolve));
}

const ENABLED_OPTIONS = {
  enabled: true,
  schedule: '0 2 * * *',
  timezone: 'Australia/Sydney',
};

describe('lib/news-cron', () => {
  it('registers exactly one schedule with the configured expression and timezone', () => {
    const stub = createStubScheduler();
    const logger = createStubLogger();
    const handle = startNewsCron(
      { enabled: true, schedule: '30 5 * * *', timezone: 'UTC' },
      { scheduler: stub.scheduler, ingest: () => Promise.resolve(), log: logger.log },
    );

    assert.equal(handle.scheduled, true);
    assert.equal(stub.calls.length, 1);
    assert.equal(stub.calls[0].expression, '30 5 * * *');
    assert.deepEqual(stub.calls[0].options, { scheduled: true, timezone: 'UTC' });
    assert.equal(logger.infos.length, 1);
    handle.stop();
  });

  it('calls the ingest function once when the scheduled callback fires', async () => {
    const stub = createStubScheduler();
    const logger = createStubLogger();
    let ingestCalls = 0;
    startNewsCron(ENABLED_OPTIONS, {
      scheduler: stub.scheduler,
      ingest: () => {
        ingestCalls += 1;
        return Promise.resolve();
      },
      log: logger.log,
    });

    stub.calls[0].job();
    await flush();

    assert.equal(ingestCalls, 1);
    assert.equal(logger.errors.length, 0);
  });

  it('logs an ingest rejection without an unhandled rejection', async () => {
    const stub = createStubScheduler();
    const logger = createStubLogger();
    const unhandled: unknown[] = [];
    const listener = (reason: unknown): void => {
      unhandled.push(reason);
    };
    process.on('unhandledRejection', listener);

    try {
      startNewsCron(ENABLED_OPTIONS, {
        scheduler: stub.scheduler,
        ingest: () => Promise.reject(new Error('boom')),
        log: logger.log,
      });

      assert.doesNotThrow(() => stub.calls[0].job());
      await flush();
      await new Promise<void>((resolve) => setTimeout(resolve, 10));

      assert.equal(unhandled.length, 0);
      assert.equal(logger.errors.length, 1);
      assert.ok(logger.errors[0].some((arg) => typeof arg === 'string' && arg.includes('boom')));
    } finally {
      process.removeListener('unhandledRejection', listener);
    }
  });

  it('stops the scheduled task through the returned handle', () => {
    const stub = createStubScheduler();
    const logger = createStubLogger();
    const handle = startNewsCron(ENABLED_OPTIONS, {
      scheduler: stub.scheduler,
      ingest: () => Promise.resolve(),
      log: logger.log,
    });

    handle.stop();
    handle.stop();
    assert.equal(stub.stopCount(), 1);
  });

  it('throws on an invalid cron expression and schedules nothing', () => {
    const stub = createStubScheduler(false);
    const logger = createStubLogger();
    assert.throws(
      () =>
        startNewsCron(
          { enabled: true, schedule: 'not a cron', timezone: 'Australia/Sydney' },
          { scheduler: stub.scheduler, ingest: () => Promise.resolve(), log: logger.log },
        ),
      /invalid cron expression/,
    );
    assert.equal(stub.calls.length, 0);
  });

  it('throws on an invalid timezone', () => {
    const stub = createStubScheduler();
    const logger = createStubLogger();
    assert.throws(
      () =>
        startNewsCron(
          { enabled: true, schedule: '0 2 * * *', timezone: 'Not/AZone' },
          { scheduler: stub.scheduler, ingest: () => Promise.resolve(), log: logger.log },
        ),
      /invalid timezone/,
    );
    assert.equal(stub.calls.length, 0);
  });

  it('schedules nothing when disabled', () => {
    const stub = createStubScheduler();
    const logger = createStubLogger();
    const handle = startNewsCron(
      { ...ENABLED_OPTIONS, enabled: false },
      { scheduler: stub.scheduler, ingest: () => Promise.resolve(), log: logger.log },
    );

    assert.equal(handle.scheduled, false);
    assert.equal(stub.calls.length, 0);
    assert.equal(logger.infos.length, 0);
    assert.doesNotThrow(() => handle.stop());
  });

  describe('isNewsCronEnabled', () => {
    const base: NewsCronConfig = {
      enabled: true,
      enabledExplicitly: false,
      schedule: DEFAULT_NEWS_CRON_SCHEDULE,
      timezone: DEFAULT_NEWS_CRON_TIMEZONE,
    };

    it('is disabled in the test environment without an explicit flag', () => {
      assert.equal(isNewsCronEnabled(base, 'test'), false);
    });

    it('is enabled in the test environment when explicitly enabled', () => {
      assert.equal(isNewsCronEnabled({ ...base, enabledExplicitly: true }, 'test'), true);
    });

    it('follows the config flag outside tests', () => {
      assert.equal(isNewsCronEnabled(base, 'production'), true);
      assert.equal(isNewsCronEnabled({ ...base, enabled: false }, 'development'), false);
    });
  });
});

describe('config/custom.js newsCron', () => {
  const customPath = path.resolve(__dirname, '../../config/custom.js');
  const keys = ['NODE_ENV', 'NEWS_CRON_ENABLED', 'NEWS_CRON_SCHEDULE', 'NEWS_CRON_TIMEZONE'];
  let saved: Record<string, string | undefined> = {};

  function loadNewsCron(): NewsCronConfig {
    delete require.cache[require.resolve(customPath)];
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const loaded = require(customPath) as { custom: { newsCron: NewsCronConfig } };
    return loaded.custom.newsCron;
  }

  beforeEach(() => {
    saved = {};
    for (const key of keys) {
      saved[key] = process.env[key];
      delete process.env[key];
    }
  });

  afterEach(() => {
    for (const key of keys) {
      const value = saved[key];
      if (value === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = value;
      }
    }
    delete require.cache[require.resolve(customPath)];
  });

  it('defaults to 02:00 Australia/Sydney and is disabled under test', () => {
    process.env.NODE_ENV = 'test';
    const config = loadNewsCron();
    assert.equal(config.schedule, '0 2 * * *');
    assert.equal(config.timezone, 'Australia/Sydney');
    assert.equal(config.enabled, false);
    assert.equal(config.enabledExplicitly, false);
  });

  it('is enabled by default outside tests', () => {
    process.env.NODE_ENV = 'production';
    const config = loadNewsCron();
    assert.equal(config.enabled, true);
  });

  it('honours explicit env overrides', () => {
    process.env.NODE_ENV = 'test';
    process.env.NEWS_CRON_ENABLED = 'true';
    process.env.NEWS_CRON_SCHEDULE = '15 3 * * *';
    process.env.NEWS_CRON_TIMEZONE = 'UTC';
    const config = loadNewsCron();
    assert.equal(config.enabled, true);
    assert.equal(config.enabledExplicitly, true);
    assert.equal(config.schedule, '15 3 * * *');
    assert.equal(config.timezone, 'UTC');
  });

  it('allows NEWS_CRON_ENABLED=false outside tests', () => {
    process.env.NODE_ENV = 'production';
    process.env.NEWS_CRON_ENABLED = 'false';
    const config = loadNewsCron();
    assert.equal(config.enabled, false);
  });
});
