import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, act } from '@testing-library/react';
import { ChatProvider } from './ChatProvider';
import { useChat } from './useChat';
import type { ChatContextValue } from './ChatContext';

const start = vi.fn();
vi.mock('./useDirectLine', () => ({
  useDirectLine: () => ({ directLine: null, status: 'idle', error: null, start }),
}));

let api: ChatContextValue | null = null;
function Probe() {
  api = useChat();
  return <span data-testid="state">{`${String(api.isOpen)}-${api.mode}`}</span>;
}

function setup() {
  render(
    <ChatProvider>
      <Probe />
    </ChatProvider>,
  );
  if (!api) throw new Error('no api');
}

const state = () => screen.getByTestId('state').textContent;

describe('ChatProvider', () => {
  beforeEach(() => {
    start.mockClear();
    api = null;
  });

  it('defaults to collapsed bubble mode with no connection', () => {
    setup();
    expect(state()).toBe('false-bubble');
    expect(api?.directLine).toBeNull();
    expect(start).not.toHaveBeenCalled();
  });

  it('open, close and toggle change isOpen', () => {
    setup();
    act(() => api?.open());
    expect(state()).toBe('true-bubble');
    act(() => api?.close());
    expect(state()).toBe('false-bubble');
    act(() => api?.toggle());
    expect(state()).toBe('true-bubble');
    act(() => api?.toggle());
    expect(state()).toBe('false-bubble');
  });

  it('startOrResume expands and starts the connection exactly once', () => {
    setup();
    act(() => api?.startOrResume());
    expect(state()).toBe('true-bubble');
    act(() => api?.close());
    act(() => api?.startOrResume());
    act(() => api?.open());
    expect(start).toHaveBeenCalledTimes(1);
  });

  it('useChat throws outside provider', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(() => render(<Probe />)).toThrow(/within a ChatProvider/);
    spy.mockRestore();
  });
});
