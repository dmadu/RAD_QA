/**
 * Test support (not a spec): holds the Sails instance lifted by
 * test/lifecycle.test.ts and exposes narrow, strictly typed accessors so
 * specs never touch untyped globals.
 */
import type { RequestListener } from 'node:http';

export type WaterlineRecord = Record<string, unknown>;

export interface WaterlineCreateQuery {
  fetch(): Promise<WaterlineRecord>;
}

export interface WaterlineModel {
  create(values: Record<string, unknown>): WaterlineCreateQuery;
  findOne(criteria: Record<string, unknown>): Promise<WaterlineRecord | undefined>;
  destroyOne(criteria: Record<string, unknown>): Promise<WaterlineRecord | undefined>;
}

export type SailsCallback = (err?: Error | null) => void;

export interface SailsTestApp {
  lift(config: Record<string, unknown>, cb: SailsCallback): void;
  lower(cb: SailsCallback): void;
  hooks: { http: { app: RequestListener } };
  models: Record<string, WaterlineModel | undefined>;
  config: Record<string, unknown>;
}

let current: SailsTestApp | undefined;

export function setSailsApp(app: SailsTestApp | undefined): void {
  current = app;
}

export function getSailsApp(): SailsTestApp {
  if (!current) {
    throw new Error('Sails has not been lifted. Is test/lifecycle.test.ts loaded first?');
  }
  return current;
}

export function getHttpApp(): RequestListener {
  return getSailsApp().hooks.http.app;
}

export function getModel(identity: string): WaterlineModel {
  const model = getSailsApp().models[identity];
  if (!model) {
    throw new Error(`Waterline model "${identity}" is not registered`);
  }
  return model;
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
