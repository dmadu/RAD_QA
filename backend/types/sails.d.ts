import type { RequestListener } from 'node:http';
import type { UserRole } from '../api/lib/roles';

declare global {
  interface CustomConfig {
    nodeEnv: string;
    isTest: boolean;
    databaseUrl: string;
    [key: string]: unknown;
  }

  /** Waterline create() result: await it, or call fetch() for the record. */
  interface WaterlineFetchable<R> extends PromiseLike<void> {
    fetch(): PromiseLike<R>;
  }

  interface WaterlineUpdate<R> {
    set(values: Partial<R>): PromiseLike<R | undefined>;
  }

  /** Minimal Waterline model interface used by this app. */
  interface WaterlineModel<R> {
    identity: string;
    tableName: string;
    create(values: Partial<R>): WaterlineFetchable<R>;
    find(criteria?: Partial<R>): PromiseLike<R[]>;
    findOne(criteria: Partial<R>): PromiseLike<R | undefined>;
    updateOne(criteria: Partial<R>): WaterlineUpdate<R>;
    destroy(criteria: Partial<R>): PromiseLike<void>;
  }

  interface UserRecord {
    id: string;
    name: string;
    email: string;
    role: UserRole;
    conversation_id: string | null;
  }

  interface AuditFields {
    created_by: string | null;
    created_date: Date | string | null;
    updated_by: string | null;
    updated_date: Date | string | null;
  }

  interface NewsSourceRecord extends AuditFields {
    id: number;
    rss_feed: string;
  }

  interface NewsRecord {
    id: number;
    title: string;
    description: string;
    published_date: Date | string;
    created_date: Date | string | null;
  }

  interface ToolsRecord extends AuditFields {
    id: number;
    name: string;
    icon: string;
    link: string;
  }

  interface KnowledgeBaseRecord extends AuditFields {
    id: number;
    name: string;
    is_chat: boolean;
    rss_feed: string | null;
  }

  interface SailsModels {
    user: WaterlineModel<UserRecord>;
    newssource: WaterlineModel<NewsSourceRecord>;
    news: WaterlineModel<NewsRecord>;
    tools: WaterlineModel<ToolsRecord>;
    knowledgebase: WaterlineModel<KnowledgeBaseRecord>;
  }

  interface SailsLog {
    error(...args: unknown[]): void;
    warn(...args: unknown[]): void;
    info(...args: unknown[]): void;
    debug(...args: unknown[]): void;
    verbose(...args: unknown[]): void;
  }

  interface SailsApp {
    config: { custom: CustomConfig; [key: string]: unknown };
    log: SailsLog;
    models: SailsModels;
    hooks: { http: { app: RequestListener }; [key: string]: unknown };
    lift(config: Record<string, unknown>, cb: (err?: Error | null) => void): void;
    lower(cb: (err?: Error | null) => void): void;
  }

  // eslint-disable-next-line no-var
  var sails: SailsApp;
}

declare module 'sails' {
  const sailsApp: SailsApp;
  export = sailsApp;
}

export {};
