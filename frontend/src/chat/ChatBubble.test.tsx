import { describe, expect, it, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ChatContext, type ChatContextValue } from './ChatContext';
import { ChatBubble } from './ChatBubble';

vi.mock('botframework-webchat', () => ({
  default: () => <div data-testid="webchat" />,
  createStore: vi.fn(),
  createDirectLine: vi.fn(),
}));

function ctx(over: Partial<ChatContextValue> = {}): ChatContextValue {
  return {
    directLine: {} as ChatContextValue['directLine'],
    store: null,
    error: null,
    isOpen: false,
    open: vi.fn(),
    close: vi.fn(),
    toggle: vi.fn(),
    mode: 'bubble',
    startOrResume: vi.fn(),
    closePanel: vi.fn(),
    ...over,
  };
}

describe('ChatBubble', () => {
  it('toggles in bubble mode', () => {
    const value = ctx();
    render(
      <ChatContext.Provider value={value}>
        <ChatBubble />
      </ChatContext.Provider>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Open Copilot chat' }));
    expect(value.toggle).toHaveBeenCalled();
  });

  it('shows WebChat when open', () => {
    render(
      <ChatContext.Provider value={ctx({ isOpen: true })}>
        <ChatBubble />
      </ChatContext.Provider>,
    );
    expect(screen.getByTestId('webchat')).toBeTruthy();
  });

  it('renders nothing in panel mode', () => {
    const { container } = render(
      <ChatContext.Provider value={ctx({ mode: 'panel', isOpen: true })}>
        <ChatBubble />
      </ChatContext.Provider>,
    );
    expect(container.innerHTML).toBe('');
  });
});
