import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ChatContext, type ChatContextValue } from '../chat/ChatContext';
import { ChatProvider } from '../chat/ChatProvider';
import { ChatBubble } from '../chat/ChatBubble';
import { FastTrackPage } from './FastTrackPage';

vi.mock('botframework-webchat', () => ({
  default: () => <div data-testid="webchat" />,
  createStore: vi.fn(),
  createDirectLine: vi.fn(),
}));

const conn = { directLine: { id: 'dl' }, store: { id: 'store' }, error: null, conversationId: 'conv-1' };
const useDirectLineMock = vi.fn(() => conn);
vi.mock('../chat/useDirectLine', () => ({ useDirectLine: () => useDirectLineMock() }));
const tokenMock = vi.fn();
vi.mock('../api/chat', () => ({ fetchChatToken: tokenMock, refreshChatToken: tokenMock }));

function App({ show = true }: { show?: boolean }) {
  return (
    <ChatProvider>
      {show && <FastTrackPage />}
      <ChatBubble />
    </ChatProvider>
  );
}

describe('FastTrackPage', () => {
  beforeEach(() => {
    useDirectLineMock.mockClear();
    tokenMock.mockClear();
    sessionStorage.clear();
  });

  it('shows the button and calls startOrResume in panel mode', () => {
    const startOrResume = vi.fn();
    const value = { startOrResume, closePanel: vi.fn() } as unknown as ChatContextValue;
    render(
      <ChatContext.Provider value={value}>
        <FastTrackPage />
      </ChatContext.Provider>,
    );
    const button = screen.getByRole('button', { name: 'Start fast track' });
    fireEvent.click(button);
    expect(startOrResume).toHaveBeenCalledWith(expect.objectContaining({ mode: 'panel' }));
  });

  it('opens the panel, hides the bubble and restores both on close', () => {
    render(<App />);
    expect(screen.getByRole('button', { name: 'Open Copilot chat' })).toBeTruthy();
    const start = screen.getByRole('button', { name: 'Start fast track' });
    fireEvent.click(start);
    expect(screen.getByRole('complementary', { name: 'Fast track chat' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Open Copilot chat' })).toBeNull();
    expect(document.body.dataset.chatPanel).toBe('open');
    fireEvent.click(screen.getByRole('button', { name: 'Close chat panel' }));
    expect(screen.queryByRole('complementary', { name: 'Fast track chat' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Open Copilot chat' }).getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(start);
  });

  it('reuses the existing connection, conversation and history', () => {
    sessionStorage.setItem('chatHistory', '["hi"]');
    render(<App />);
    const callsBefore = useDirectLineMock.mock.calls.length;
    fireEvent.click(screen.getByRole('button', { name: 'Start fast track' }));
    // Re-renders read the same hook; it is never asked for a new connection.
    for (const result of useDirectLineMock.mock.results.slice(callsBefore)) {
      expect(result.value).toBe(conn);
    }
    expect(tokenMock).not.toHaveBeenCalled();
    expect(conn.conversationId).toBe('conv-1');
    expect(sessionStorage.getItem('chatHistory')).toBe('["hi"]');
  });

  it('restores bubble mode when leaving the page with the panel open', () => {
    const { rerender } = render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Start fast track' }));
    rerender(<App show={false} />);
    expect(screen.queryByRole('complementary', { name: 'Fast track chat' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Open Copilot chat' })).toBeTruthy();
    expect(document.body.dataset.chatPanel).toBeUndefined();
  });
});
