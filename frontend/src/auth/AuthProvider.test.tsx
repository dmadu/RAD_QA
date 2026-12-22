import { act, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider, useAuth, type AuthContextValue } from './AuthProvider';
import { CHAT_HISTORY_STORAGE_KEY, saveChatHistory } from '../chat/chatHistory';

describe('AuthProvider logout', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    window.sessionStorage.clear();
  });

  it('clears chat history from sessionStorage and never uses localStorage', async () => {
    const spies = (['setItem', 'getItem', 'removeItem', 'clear'] as const).map((m) => vi.spyOn(Storage.prototype, m));
    saveChatHistory({ conversationId: 'c1', watermark: '1', activities: [{ id: 'a1', type: 'message' }] });
    expect(window.sessionStorage.getItem(CHAT_HISTORY_STORAGE_KEY)).not.toBeNull();

    const innerLogout = vi.fn().mockResolvedValue(undefined);
    const value: AuthContextValue = {
      isAuthenticated: true,
      login: vi.fn().mockResolvedValue(undefined),
      logout: innerLogout,
      getAccessToken: vi.fn().mockResolvedValue('t'),
    };
    let auth: AuthContextValue | null = null;
    function Probe() {
      auth = useAuth();
      return null;
    }
    render(
      <AuthProvider value={value}>
        <Probe />
      </AuthProvider>,
    );
    await act(async () => {
      await auth?.logout();
    });

    expect(innerLogout).toHaveBeenCalledTimes(1);
    expect(window.sessionStorage.getItem(CHAT_HISTORY_STORAGE_KEY)).toBeNull();
    for (const spy of spies) {
      expect(spy.mock.contexts.some((ctx) => ctx === window.localStorage)).toBe(false);
    }
    expect(window.localStorage.length).toBe(0);
  });
});
