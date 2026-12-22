import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('./client', () => ({
  apiRequest: vi.fn(),
}));

import { apiRequest } from './client';
import {
  getChatToken,
  refreshChatToken,
  saveConversationId,
  type ChatTokenRefreshResponse,
  type ChatTokenResponse,
  type SaveConversationResponse,
} from './chat';

const mockedRequest = vi.mocked(apiRequest);

describe('chat api', () => {
  beforeEach(() => {
    mockedRequest.mockReset();
  });

  it('getChatToken POSTs /api/chat/token and returns the typed response', async () => {
    const response: ChatTokenResponse = { token: 'tok', expires_in: 1800, conversationId: 'conv-1' };
    mockedRequest.mockResolvedValueOnce(response);

    await expect(getChatToken()).resolves.toEqual(response);
    expect(mockedRequest).toHaveBeenCalledTimes(1);
    expect(mockedRequest).toHaveBeenCalledWith('/api/chat/token', { method: 'POST' });
  });

  it('refreshChatToken POSTs the token to /api/chat/token/refresh', async () => {
    const response: ChatTokenRefreshResponse = { token: 'tok-2', expires_in: 1800 };
    mockedRequest.mockResolvedValueOnce(response);

    await expect(refreshChatToken('tok-1')).resolves.toEqual(response);
    expect(mockedRequest).toHaveBeenCalledWith('/api/chat/token/refresh', {
      method: 'POST',
      body: { token: 'tok-1' },
    });
  });

  it('saveConversationId PUTs the conversation id to /api/me/conversation', async () => {
    const response: SaveConversationResponse = {
      id: 'oid-1',
      name: 'Test User',
      email: 'test@uts.edu.au',
      role: 'RAD_USER',
      conversation_id: 'conv-1',
    };
    mockedRequest.mockResolvedValueOnce(response);

    await expect(saveConversationId('conv-1')).resolves.toEqual(response);
    expect(mockedRequest).toHaveBeenCalledWith('/api/me/conversation', {
      method: 'PUT',
      body: { conversationId: 'conv-1' },
    });
  });

  it('propagates API errors from the client', async () => {
    const error = new Error('Upstream failure');
    mockedRequest.mockRejectedValueOnce(error);
    await expect(getChatToken()).rejects.toBe(error);

    mockedRequest.mockRejectedValueOnce(error);
    await expect(refreshChatToken('tok')).rejects.toBe(error);

    mockedRequest.mockRejectedValueOnce(error);
    await expect(saveConversationId('conv')).rejects.toBe(error);
  });
});
