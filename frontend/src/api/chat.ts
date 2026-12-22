import { apiRequest } from './client';

/**
 * Response of POST /api/chat/token
 * (backend/api/controllers/chat/token.ts).
 * `expires_in` is the Direct Line token lifetime in seconds.
 */
export interface ChatTokenResponse {
  token: string;
  expires_in: number;
  conversationId: string;
}

/**
 * Response of POST /api/chat/token/refresh
 * (backend/api/controllers/chat/refresh-token.ts).
 * `expires_in` is the refreshed token lifetime in seconds.
 */
export interface ChatTokenRefreshResponse {
  token: string;
  expires_in: number;
}

/**
 * Response of PUT /api/me/conversation
 * (backend/api/controllers/me/update-conversation.ts): the updated user record.
 */
export interface SaveConversationResponse {
  id: string;
  name: string;
  email: string;
  role: string;
  conversation_id: string | null;
}

export const CHAT_TOKEN_PATH = '/api/chat/token';
export const CHAT_TOKEN_REFRESH_PATH = '/api/chat/token/refresh';
export const ME_CONVERSATION_PATH = '/api/me/conversation';

/** Obtain a new Direct Line token for the signed-in user. */
export function getChatToken(): Promise<ChatTokenResponse> {
  return apiRequest<ChatTokenResponse>(CHAT_TOKEN_PATH, { method: 'POST' });
}

/** Refresh an existing Direct Line token; the conversation stays the same. */
export function refreshChatToken(token: string): Promise<ChatTokenRefreshResponse> {
  return apiRequest<ChatTokenRefreshResponse>(CHAT_TOKEN_REFRESH_PATH, {
    method: 'POST',
    body: { token },
  });
}

/** Persist the current Copilot conversation ID on the user record. */
export function saveConversationId(conversationId: string): Promise<SaveConversationResponse> {
  return apiRequest<SaveConversationResponse>(ME_CONVERSATION_PATH, {
    method: 'PUT',
    body: { conversationId },
  });
}
