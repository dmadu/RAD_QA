import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  CHAT_HISTORY_STORAGE_KEY,
  appendActivity,
  clearChatHistory,
  loadChatHistory,
  saveChatHistory,
} from './chatHistory';

const methods = ['setItem', 'getItem', 'removeItem', 'clear'] as const;

function spyStorage() {
  return methods.map((m) => vi.spyOn(Storage.prototype, m));
}

function expectLocalStorageUnused(spies: ReturnType<typeof spyStorage>) {
  for (const spy of spies) {
    expect(spy.mock.contexts.some((ctx) => ctx === window.localStorage)).toBe(false);
  }
  expect(window.localStorage.length).toBe(0);
}

describe('chatHistory', () => {
  let spies: ReturnType<typeof spyStorage>;

  beforeEach(() => {
    window.sessionStorage.clear();
    spies = spyStorage();
  });

  afterEach(() => {
    expectLocalStorageUnused(spies);
    vi.restoreAllMocks();
  });

  it('round-trips conversation ID, watermark and activities', () => {
    saveChatHistory({
      conversationId: 'c1',
      watermark: '3',
      activities: [{ id: 'a1', type: 'message', text: 'hi' }],
    });
    expect(loadChatHistory()).toEqual({
      conversationId: 'c1',
      watermark: '3',
      activities: [{ id: 'a1', type: 'message', text: 'hi' }],
    });
  });

  it('de-duplicates appended activities by id', () => {
    appendActivity({ id: 'c1|0000001', type: 'message', conversation: { id: 'c1' } });
    appendActivity({ id: 'c1|0000001', type: 'message', conversation: { id: 'c1' } });
    appendActivity({ id: 'c1|0000002', type: 'message', conversation: { id: 'c1' } }, '2');
    const history = loadChatHistory();
    expect(history?.activities.map((a) => a.id)).toEqual(['c1|0000001', 'c1|0000002']);
    expect(history?.conversationId).toBe('c1');
    expect(history?.watermark).toBe('2');
  });

  it('returns null for malformed or wrong-shaped data', () => {
    window.sessionStorage.setItem(CHAT_HISTORY_STORAGE_KEY, '{not json');
    expect(loadChatHistory()).toBeNull();
    window.sessionStorage.setItem(CHAT_HISTORY_STORAGE_KEY, JSON.stringify({ version: 1, activities: 'x' }));
    expect(loadChatHistory()).toBeNull();
  });

  it('clearChatHistory removes the key', () => {
    saveChatHistory({ conversationId: 'c1', watermark: null, activities: [] });
    clearChatHistory();
    expect(window.sessionStorage.getItem(CHAT_HISTORY_STORAGE_KEY)).toBeNull();
  });

  it('never uses localStorage', () => {
    saveChatHistory({ conversationId: 'c1', watermark: '1', activities: [] });
    appendActivity({ id: 'a2', type: 'message' });
    loadChatHistory();
    clearChatHistory();
    expectLocalStorageUnused(spies);
  });
});
