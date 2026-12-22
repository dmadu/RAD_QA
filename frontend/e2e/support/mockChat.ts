import type { Page, Route } from '@playwright/test';
import {
  CHAT_TOKEN_REFRESH_RESPONSE,
  CHAT_TOKEN_RESPONSE,
  CONVERSATION_USER_RESPONSE,
} from '../fixtures/chat-data';

export interface ChatApiCalls {
  token: number;
  refresh: number;
  conversation: number;
}

async function json(route: Route, status: number, body: unknown): Promise<void> {
  await route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });
}

/**
 * Mocks the chat endpoints of the RAD API. Register after mockApi(page) so
 * these handlers take precedence over any generic /api catch-all.
 */
export async function mockChatApi(page: Page): Promise<ChatApiCalls> {
  const calls: ChatApiCalls = { token: 0, refresh: 0, conversation: 0 };

  await page.route('**/api/chat/token', async (route) => {
    if (route.request().method() !== 'POST') return route.fallback();
    calls.token += 1;
    await json(route, 200, CHAT_TOKEN_RESPONSE);
  });

  await page.route('**/api/chat/token/refresh', async (route) => {
    if (route.request().method() !== 'POST') return route.fallback();
    calls.refresh += 1;
    await json(route, 200, CHAT_TOKEN_REFRESH_RESPONSE);
  });

  await page.route('**/api/me/conversation', async (route) => {
    if (route.request().method() !== 'PUT') return route.fallback();
    calls.conversation += 1;
    const body = route.request().postDataJSON() as { conversationId?: string } | null;
    await json(route, 200, {
      ...CONVERSATION_USER_RESPONSE,
      conversation_id: body?.conversationId ?? CONVERSATION_USER_RESPONSE.conversation_id,
    });
  });

  return calls;
}
