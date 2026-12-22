import { describe, expect, it, vi } from 'vitest';
import { render, screen, act } from '@testing-library/react';
import { ChatProvider } from './ChatProvider';
import { useChat } from './useChat';
import type { ChatContextValue } from './ChatContext';

vi.mock('botframework-webchat', () => ({
  default: () => <div data-testid="webchat" />,
  createStore: vi.fn(),
  createDirectLine: vi.fn(),
}));

const conn = { directLine: { id: 'dl' }, store: { id: 'store' }, error: null };
vi.mock('./useDirectLine', () => ({ useDirectLine: () => conn }));

let api: ChatContextValue | null = null;
function Probe() {
  api = useChat();
  return <span data-testid="mode">{`${api.mode}:${String(api.isOpen)}`}</span>;
}

describe('ChatProvider', () => {
  it('starts in collapsed bubble mode and toggles', () => {
    render(
      <ChatProvider>
        <Probe />
      </ChatProvider>,
    );
    expect(screen.getByTestId('mode').textContent).toBe('bubble:false');
    act(() => api?.toggle());
    expect(screen.getByTestId('mode').textContent).toBe('bubble:true');
  });

  it('switches to panel mode and back with the same connection', () => {
    render(
      <ChatProvider>
        <Probe />
      </ChatProvider>,
    );
    const before = api?.directLine;
    act(() => api?.startOrResume({ mode: 'panel' }));
    expect(screen.getByTestId('mode').textContent).toBe('panel:false');
    expect(screen.getByRole('complementary', { name: 'Fast track chat' })).toBeTruthy();
    expect(api?.directLine).toBe(before);
    act(() => api?.closePanel());
    expect(screen.getByTestId('mode').textContent).toBe('bubble:false');
    expect(screen.queryByRole('complementary')).toBeNull();
  });

  it('throws outside the provider', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(() => render(<Probe />)).toThrow();
    spy.mockRestore();
  });
});
