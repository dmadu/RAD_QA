/**
 * Chat mock data for e2e tests. The shapes match the contracts consumed by
 * src/api/chat.ts (POST /api/chat/token, POST /api/chat/token/refresh,
 * PUT /api/me/conversation) and the Direct Line v3 REST/stream protocol.
 * Kept next to fixtures/api-data.ts and never imported by src/.
 */

export const CHAT_CONVERSATION_ID = 'e2e-conversation-0001';
export const CHAT_TOKEN = 'e2e-directline-token';
export const CHAT_REFRESHED_TOKEN = 'e2e-directline-token-refreshed';
export const BOT_GREETING = 'Hello from the e2e Copilot stub.';

export interface ChatTokenResponse {
  token: string;
  conversationId: string;
  expires_in: number;
}

export const CHAT_TOKEN_RESPONSE: ChatTokenResponse = {
  token: CHAT_TOKEN,
  conversationId: CHAT_CONVERSATION_ID,
  expires_in: 1800,
};

export const CHAT_TOKEN_REFRESH_RESPONSE: ChatTokenResponse = {
  token: CHAT_REFRESHED_TOKEN,
  conversationId: CHAT_CONVERSATION_ID,
  expires_in: 1800,
};

export const CONVERSATION_USER_RESPONSE = {
  id: 'e2e-user-oid',
  name: 'E2E Test User',
  email: 'e2e.user@uts.edu.au',
  role: 'RAD_USER',
  conversation_id: CHAT_CONVERSATION_ID,
};

export interface DirectLineActivity {
  type: 'message';
  id: string;
  timestamp: string;
  channelId: 'directline';
  conversation: { id: string };
  from: { id: string; name: string; role: 'bot' | 'user' };
  text: string;
  replyToId?: string;
}

export function botGreeting(conversationId: string): DirectLineActivity {
  return {
    type: 'message',
    id: `${conversationId}|0000000`,
    timestamp: new Date().toISOString(),
    channelId: 'directline',
    conversation: { id: conversationId },
    from: { id: 'copilot-bot', name: 'Copilot', role: 'bot' },
    text: BOT_GREETING,
  };
}
