import type { Page, Route, WebSocketRoute } from '@playwright/test';
import { CHAT_CONVERSATION_ID, CHAT_TOKEN, botGreeting } from '../fixtures/chat-data';
import type { DirectLineActivity } from '../fixtures/chat-data';

export interface DirectLineCalls {
  conversationsStarted: number;
  conversationsResumed: number;
  activitiesPosted: number;
  activitiesPolled: number;
  socketsOpened: number;
  unknown: string[];
}

export function isLocalHost(hostname: string): boolean {
  return hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '[::1]';
}

/** Any non-local host serving the Direct Line v3 API (global or regional domain). */
export function isDirectLineUrl(url: URL): boolean {
  return !isLocalHost(url.hostname) && url.pathname.includes('/v3/directline/');
}

function conversationBody(url: URL, conversationId: string): Record<string, unknown> {
  return {
    conversationId,
    token: CHAT_TOKEN,
    expires_in: 1800,
    streamUrl: `wss://${url.host}/v3/directline/conversations/${conversationId}/stream?watermark=-&t=${CHAT_TOKEN}`,
  };
}

async function json(route: Route, status: number, body: unknown): Promise<void> {
  await route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });
}

/**
 * Stubs every Direct Line call made by WebChat (createDirectLine):
 * conversation start/resume, activity post/get, token refresh and the
 * WebSocket stream. The stream pushes a bot greeting so tests can prove
 * that WebChat is connected rather than silently disconnected.
 */
export async function mockDirectLine(page: Page): Promise<DirectLineCalls> {
  const calls: DirectLineCalls = {
    conversationsStarted: 0,
    conversationsResumed: 0,
    activitiesPosted: 0,
    activitiesPolled: 0,
    socketsOpened: 0,
    unknown: [],
  };
  const sockets: WebSocketRoute[] = [];
  let seq = 1;

  const push = (activity: DirectLineActivity): void => {
    for (const ws of sockets) ws.send(JSON.stringify({ activities: [activity], watermark: String(seq) }));
  };

  await page.route(isDirectLineUrl, async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    const path = url.pathname.replace(/^.*\/v3\/directline/, '');
    const method = req.method();
    const convMatch = /^\/conversations\/([^/]+)(\/activities)?\/?$/.exec(path);

    if (method === 'POST' && /^\/conversations\/?$/.test(path)) {
      calls.conversationsStarted += 1;
      return json(route, 201, conversationBody(url, CHAT_CONVERSATION_ID));
    }
    if (method === 'POST' && path.startsWith('/tokens/refresh')) {
      return json(route, 200, { conversationId: CHAT_CONVERSATION_ID, token: CHAT_TOKEN, expires_in: 1800 });
    }
    if (convMatch && !convMatch[2] && method === 'GET') {
      calls.conversationsResumed += 1;
      return json(route, 200, conversationBody(url, decodeURIComponent(convMatch[1])));
    }
    if (convMatch && convMatch[2] && method === 'POST') {
      calls.activitiesPosted += 1;
      const conversationId = decodeURIComponent(convMatch[1]);
      const id = `${conversationId}|${String(seq).padStart(7, '0')}`;
      seq += 1;
      const sent = req.postDataJSON() as { text?: string } | null;
      push({ ...botGreeting(conversationId), id, from: { id: 'e2e-user', name: 'E2E', role: 'user' }, text: sent?.text ?? '' });
      return json(route, 200, { id });
    }
    if (convMatch && convMatch[2] && method === 'GET') {
      calls.activitiesPolled += 1;
      const conversationId = decodeURIComponent(convMatch[1]);
      return json(route, 200, { activities: [botGreeting(conversationId)], watermark: '1' });
    }
    calls.unknown.push(`${method} ${url.href}`);
    return json(route, 404, { error: { code: 'NotFound', message: 'Unstubbed Direct Line path' } });
  });

  await page.routeWebSocket(isDirectLineUrl, (ws) => {
    calls.socketsOpened += 1;
    sockets.push(ws);
    const match = /\/conversations\/([^/]+)\/stream/.exec(new URL(ws.url()).pathname);
    const conversationId = match ? decodeURIComponent(match[1]) : CHAT_CONVERSATION_ID;
    ws.send(JSON.stringify({ activities: [botGreeting(conversationId)], watermark: '1' }));
    ws.onMessage(() => undefined);
    ws.onClose(() => {
      const i = sockets.indexOf(ws);
      if (i >= 0) sockets.splice(i, 1);
    });
  });

  return calls;
}
