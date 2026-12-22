import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ChatProvider } from './ChatProvider';
import { ChatBubble } from './ChatBubble';

interface StubProps {
  directLine: unknown;
  userID?: string;
}

const webChatProps: StubProps[] = [];
const fakeDirectLine = { id: 'dl' };
const dlState: { directLine: unknown; status: string; error: unknown; start: () => void } = {
  directLine: fakeDirectLine,
  status: 'connected',
  error: null,
  start: vi.fn(),
};

vi.mock('botframework-webchat', () => ({
  default: (props: StubProps) => {
    webChatProps.push(props);
    return <div data-testid="webchat">{props.userID}</div>;
  },
}));
vi.mock('./useDirectLine', () => ({ useDirectLine: () => dlState }));
vi.mock('../auth/useCurrentUser', () => ({
  useCurrentUser: () => ({ user: { id: 'oid-123', name: 'Test', email: 't@uts.edu.au' } }),
}));

function setup() {
  render(
    <ChatProvider>
      <ChatBubble />
    </ChatProvider>,
  );
  return screen.getByRole('button', { name: 'Open Copilot chat' });
}

describe('ChatBubble', () => {
  beforeEach(() => {
    webChatProps.length = 0;
    dlState.directLine = fakeDirectLine;
    dlState.status = 'connected';
    dlState.error = null;
  });

  it('renders collapsed with accessible name and no WebChat', () => {
    const toggle = setup();
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(toggle).toHaveAttribute('aria-controls');
    expect(screen.queryByTestId('webchat')).not.toBeInTheDocument();
  });

  it.each([['click'], ['{Enter}'], [' ']])('expands via %s', async (action) => {
    const user = userEvent.setup();
    const toggle = setup();
    if (action === 'click') await user.click(toggle);
    else {
      toggle.focus();
      await user.keyboard(action);
    }
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('region', { name: 'Copilot chat' })).toBeInTheDocument();
    expect(screen.getByTestId('webchat')).toBeInTheDocument();
    const last = webChatProps[webChatProps.length - 1];
    expect(last.directLine).toBe(fakeDirectLine);
    expect(last.userID).toBe('oid-123');
  });

  it('Escape inside window collapses and restores focus', async () => {
    const user = userEvent.setup();
    const toggle = setup();
    await user.click(toggle);
    screen.getByRole('button', { name: 'Close Copilot chat' }).focus();
    await user.keyboard('{Escape}');
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(toggle).toHaveFocus();
  });

  it('close button collapses and restores focus', async () => {
    const user = userEvent.setup();
    const toggle = setup();
    await user.click(toggle);
    await user.click(screen.getByRole('button', { name: 'Close Copilot chat' }));
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(toggle).toHaveFocus();
  });

  it('shows pending status while connecting', async () => {
    dlState.directLine = null;
    dlState.status = 'connecting';
    const user = userEvent.setup();
    await user.click(setup());
    expect(screen.getByRole('status')).toHaveTextContent(/connecting/i);
    expect(screen.queryByTestId('webchat')).not.toBeInTheDocument();
  });

  it('shows alert on error instead of WebChat', async () => {
    dlState.directLine = null;
    dlState.status = 'error';
    dlState.error = new Error('boom');
    const user = userEvent.setup();
    await user.click(setup());
    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.queryByTestId('webchat')).not.toBeInTheDocument();
  });
});
