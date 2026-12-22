/**
 * news-cron
 *
 * Plain scheduling module for the daily RSS news ingestion job.
 *
 * The Sails hook in api/hooks/news-cron is a thin wrapper around this module.
 * The cron scheduler and the ingest function are injected so unit tests can
 * stub them without timers or a database.
 *
 * Ingestion logic itself stays in lib/news-ingestion.ts and the ingest-news
 * helper. This module only decides *when* the helper runs.
 */

export const DEFAULT_NEWS_CRON_SCHEDULE = '0 2 * * *';
export const DEFAULT_NEWS_CRON_TIMEZONE = 'Australia/Sydney';

/** Shape of sails.config.custom.newsCron (built in config/custom.js). */
export interface NewsCronConfig {
  /** Resolved enabled flag (NEWS_CRON_ENABLED or the environment default). */
  enabled: boolean;
  /** True when NEWS_CRON_ENABLED was set explicitly in the environment. */
  enabledExplicitly: boolean;
  /** node-cron expression, default '0 2 * * *'. */
  schedule: string;
  /** IANA timezone, default 'Australia/Sydney'. */
  timezone: string;
}

export interface NewsCronLogger {
  info(...args: unknown[]): void;
  error(...args: unknown[]): void;
}

/** Minimal view of a node-cron ScheduledTask. */
export interface CronTask {
  stop(): unknown;
}

export interface CronScheduleOptions {
  scheduled: boolean;
  timezone: string;
}

/** Minimal view of the node-cron module used by this job. */
export interface CronScheduler {
  validate(expression: string): boolean;
  schedule(expression: string, job: () => void, options: CronScheduleOptions): CronTask;
}

export interface NewsCronOptions {
  enabled: boolean;
  schedule: string;
  timezone: string;
}

export interface NewsCronDeps {
  scheduler: CronScheduler;
  /** Runs one ingestion (normally sails.helpers.ingestNews()). */
  ingest: () => PromiseLike<unknown>;
  log: NewsCronLogger;
}

export interface NewsCronHandle {
  /** True when a cron task was registered. */
  readonly scheduled: boolean;
  /** Runs the job body once; never rejects. */
  runJob(): Promise<void>;
  /** Stops the scheduled task (idempotent). */
  stop(): void;
}

/**
 * Decides whether the cron should be active for the given Sails environment.
 * In the test environment the job only runs when NEWS_CRON_ENABLED was set
 * explicitly to true, even if the config default says otherwise.
 */
export function isNewsCronEnabled(config: NewsCronConfig, environment: string): boolean {
  if (environment === 'test' && !config.enabledExplicitly) {
    return false;
  }
  return config.enabled;
}

/** Returns a log-safe description of an error (no stack, no request data). */
export function describeError(err: unknown): string {
  if (err instanceof Error) {
    return `${err.name}: ${err.message}`;
  }
  if (typeof err === 'string') {
    return err;
  }
  return 'Unknown error';
}

function isValidTimezone(timezone: string): boolean {
  if (timezone.trim() === '') {
    return false;
  }
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: timezone });
    return true;
  } catch {
    return false;
  }
}

/**
 * Validates the configuration and, when enabled, registers exactly one cron
 * task that runs the ingest function on every tick.
 *
 * Throws when the cron expression or timezone is invalid so a misconfiguration
 * fails Sails lift instead of silently never scheduling.
 */
export function startNewsCron(options: NewsCronOptions, deps: NewsCronDeps): NewsCronHandle {
  const { scheduler, ingest, log } = deps;
  const { schedule, timezone } = options;

  if (typeof schedule !== 'string' || !scheduler.validate(schedule)) {
    throw new Error(
      `news-cron: invalid cron expression "${String(schedule)}" (check NEWS_CRON_SCHEDULE)`,
    );
  }
  if (!isValidTimezone(timezone)) {
    throw new Error(`news-cron: invalid timezone "${timezone}" (check NEWS_CRON_TIMEZONE)`);
  }

  const runJob = async (): Promise<void> => {
    // Top-level job boundary: a failed run must never become an unhandled
    // rejection. Per-feed warnings and the run summary are logged by the helper.
    try {
      await ingest();
    } catch (err) {
      log.error('news-cron: scheduled news ingestion failed: %s', describeError(err));
    }
  };

  if (!options.enabled) {
    return {
      scheduled: false,
      runJob,
      stop: () => undefined,
    };
  }

  let task: CronTask | undefined = scheduler.schedule(
    schedule,
    () => {
      void runJob();
    },
    { scheduled: true, timezone },
  );

  log.info(
    'news-cron: daily news ingestion scheduled with expression "%s" in timezone %s',
    schedule,
    timezone,
  );

  return {
    scheduled: true,
    runJob,
    stop: () => {
      if (task) {
        task.stop();
        task = undefined;
      }
    },
  };
}
