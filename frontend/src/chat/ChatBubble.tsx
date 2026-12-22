import { useEffect, useId, useRef, type KeyboardEvent } from 'react';
import ReactWebChat from 'botframework-webchat';
import { useChat } from './useChat';
import { useCurrentUser } from '../auth/useCurrentUser';
import styles from './ChatBubble.module.css';

export function ChatBubble(): JSX.Element {
  const { isOpen, toggle, close, directLine, status, error } = useChat();
  const { user } = useCurrentUser();
  const windowId = useId();
  const titleId = useId();
  const toggleRef = useRef<HTMLButtonElement>(null);
  const wasOpenRef = useRef(isOpen);

  // Restore focus to the toggle whenever the chat collapses (Escape, close button or context close()).
  useEffect(() => {
    if (wasOpenRef.current && !isOpen) {
      toggleRef.current?.focus();
    }
    wasOpenRef.current = isOpen;
  }, [isOpen]);

  const onWindowKeyDown = (event: KeyboardEvent<HTMLElement>): void => {
    if (event.key === 'Escape') {
      event.stopPropagation();
      close();
    }
  };

  const renderBody = (): JSX.Element => {
    if (error || status === 'error') {
      return (
        <p role="alert" className={styles.error}>
          Copilot chat is unavailable right now. Please try again later.
        </p>
      );
    }
    if (!directLine) {
      return (
        <p role="status" className={styles.status}>
          Connecting to Copilot…
        </p>
      );
    }
    return (
      <div className={styles.webchat}>
        <ReactWebChat directLine={directLine} userID={user?.id} />
      </div>
    );
  };

  return (
    <div className={styles.root}>
      {/* eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions */}
      <section
        id={windowId}
        className={styles.window}
        aria-label="Copilot chat"
        hidden={!isOpen}
        onKeyDown={onWindowKeyDown}
      >
        {isOpen && (
          <>
            <div className={styles.header}>
              <h2 id={titleId} className={styles.title}>
                Copilot chat
              </h2>
              <button
                type="button"
                className={styles.closeButton}
                aria-label="Close Copilot chat"
                onClick={close}
              >
                Close
              </button>
            </div>
            <div className={styles.body}>{renderBody()}</div>
          </>
        )}
      </section>
      <button
        ref={toggleRef}
        type="button"
        className={styles.toggle}
        aria-label={isOpen ? 'Hide Copilot chat' : 'Open Copilot chat'}
        aria-expanded={isOpen}
        aria-controls={windowId}
        onClick={toggle}
      >
        <span aria-hidden="true">Chat</span>
      </button>
    </div>
  );
}
