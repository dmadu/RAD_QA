import { act, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ChatProvider } from './ChatProvider';
import { useChat } from './useChat';
import { useDirectLine } from './useDirectLine';
import { saveConversationId } from '../api/me';
import { CHAT_HISTORY_STORAGE_KEY } from './chatHistory';

vi.mock('./useDirectLine', () => ({ useDirectLine: vi.fn() }));
vi.mock('../api/me', () => ({ saveConversationId: vi.fn() }));

type HookResult = ReturnType<typeof useDirectLine>;

function fakeDirectLine(live: unknown[] = []) {
  return {
    activity$: {
      subscribe(observer: { next: (v: unknown) => void }) {
        live.forEach((a) => observer.next(a));
        return { unsubscribe: () => undefined };
      },
    },
    connectionStatus$: { subscribe: () => ({ unsubscribe: () => undefined }) },
    postActivity: vi.fn(),
  };
}

function mockHook(conversationId: string | null, directLine: unknown = fakeDirectLine()) {
  vi.mocked(useDirectLine).mockReturnValue({ directLine, conversationId, error: null } as unknown as HookResult);
}

function Probe() {
  const chat = useChat() as unknown as {
    directLine?: { activity$: { subscribe: (o: { next: (v: unknown) => void }) => unknown } } | null;
  };
  const ids: string[] = [];
  chat.directLine?.activity$.subscribe({
    next: (v) => {
      const id = (v as { id?: string }).id;
      if (id) ids.push(id);
    },
  });
  return <div data-testid="ids">{ids.join(',')}</div>;
}

const lsSpies = () => (['setItem', 'getItem', 'removeItem', 'clear'] as const).map((m) => vi.spyOn(Storage.prototype, m));

describe('ChatProvider persistence', () => {
  let spies: ReturnType<typeof lsSpies>;

  beforeEach(() => {
    window.sessionStorage.clear();
    vi.mocked(saveConversationId).mockReset();
    vi.mocked(saveConversationId).mockResolvedValue(undefined as never);
    spies = lsSpies();
  });

  afterEach(() => {
    for (const spy of spies) {
      expect(spy.mock.contexts.some((ctx) => ctx === window.localStorage)).toBe(false);
    }
    expect(window.localStorage.length).toBe(0);
    vi.restoreAllMocks();
  });

  it('saves the conversation ID once per ID and again when it changes', async () => {
    mockHook(null);
    const { rerender } = render(<ChatProvider><Probe /></ChatProvider>);
    expect(saveConversationId).not.toHaveBeenCalled();

    mockHook('conv-1');
    rerender(<ChatProvider><Probe /></ChatProvider>);
    rerender(<ChatProvider><Probe /></ChatProvider>);
    await waitFor(() => expect(saveConversationId).toHaveBeenCalledTimes(1));
    expect(saveConversationId).toHaveBeenCalledWith('conv-1');

    mockHook('conv-2');
    rerender(<ChatProvider><Probe /></ChatProvider>);
    await waitFor(() => expect(saveConversationId).toHaveBeenCalledTimes(2));
    expect(saveConversationId).toHaveBeenLastCalledWith('conv-2');
  });

  it('keeps rendering when saveConversationId rejects', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    vi.mocked(saveConversationId).mockRejectedValue(new Error('fail'));
    mockHook('conv-x');
    render(<ChatProvider><p>still here</p></ChatProvider>);
    await act(async () => {
      await Promise.resolve();
    });
    expect(screen.getByText('still here')).toBeInTheDocument();
    expect(warn).toHaveBeenCalled();
  });

  it('restores stored activities without duplicates after remount', () => {
    window.sessionStorage.setItem(
      CHAT_HISTORY_STORAGE_KEY,
      JSON.stringify({
        version: 1,
        conversationId: 'conv-1',
        watermark: '2',
        activities: [
          { id: 'conv-1|0000001', type: 'message', text: 'hello' },
          { id: 'conv-1|0000002', type: 'message', text: 'hi there' },
        ],
      }),
    );
    mockHook('conv-1', fakeDirectLine([{ id: 'conv-1|0000002', type: 'message' }, { id: 'conv-1|0000003', type: 'message' }]));
    const first = render(<ChatProvider><Probe /></ChatProvider>);
    expect(screen.getByTestId('ids').textContent).toBe('conv-1|0000001,conv-1|0000002,conv-1|0000003');
    first.unmount();

    mockHook('conv-1', fakeDirectLine());
    render(<ChatProvider><Probe /></ChatProvider>);
    expect(screen.getByTestId('ids').textContent).toBe('conv-1|0000001,conv-1|0000002,conv-1|0000003');
  });
});
