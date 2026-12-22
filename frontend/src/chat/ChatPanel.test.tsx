import { describe, expect, it, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ChatContext, type ChatContextValue } from './ChatContext';
import { ChatPanel } from './ChatPanel';

vi.mock('botframework-webchat', () => ({
  default: () => <div data-testid="webchat" />,
  createStore: vi.fn(),
  createDirectLine: vi.fn(),
}));

function ctx(): ChatContextValue {
  return {
    directLine: {} as ChatContextValue['directLine'],
    store: null,
    error: null,
    isOpen: false,
    open: vi.fn(),
    close: vi.fn(),
    toggle: vi.fn(),
    mode: 'panel',
    startOrResume: vi.fn(),
    closePanel: vi.fn(),
  };
}

describe('ChatPanel', () => {
  it('renders a landmark named by its heading with WebChat and Close', () => {
    const onClose = vi.fn();
    render(
      <ChatContext.Provider value={ctx()}>
        <ChatPanel onClose={onClose} />
      </ChatContext.Provider>,
    );
    const region = screen.getByRole('complementary', { name: 'Fast track chat' });
    expect(region).toBeTruthy();
    expect(screen.getByTestId('webchat')).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByRole('heading', { name: 'Fast track chat' }));
    fireEvent.click(screen.getByRole('button', { name: 'Close chat panel' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
