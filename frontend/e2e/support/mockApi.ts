import { test as base, expect, type Page, type Route } from '@playwright/test';
import { RAD_USER, type ApiUser } from '../fixtures/users';
import { dashboardFor, errorBody, KNOWLEDGE_BASE, NEWS, NEWS_SOURCES, TOOLS } from '../fixtures/api-data';

interface Fixture {
  method: string;
  path: RegExp;
  respond: (user: ApiUser, match: RegExpMatchArray) => { status: number; body: unknown };
}

const ok = (body: unknown) => ({ status: 200, body });
const notFound = () => ({ status: 404, body: errorBody('NOT_FOUND', 'Not found') });

const FIXTURES: Fixture[] = [
  { method: 'GET', path: /^\/api\/me$/, respond: (u) => ok(u) },
  { method: 'PUT', path: /^\/api\/me\/conversation$/, respond: (u) => ok(u) },
  { method: 'GET', path: /^\/api\/dashboard$/, respond: (u) => ok(dashboardFor(u)) },
  { method: 'GET', path: /^\/api\/news$/,