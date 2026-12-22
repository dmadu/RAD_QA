import { useEffect, useId, useRef } from 'react';
import ReactWebChat from 'botframework-webchat';
import { useChat } from './useChat';
import styles from './ChatPanel.module.css';

interface ChatPanelProps {
  onClose: () => void;
}

/** Non-modal right-half panel showing the shared Copilot WebChat. */
export function ChatPanel({ onClose }: ChatPanelProps) {
  const { directLine, store, error } = useChat();
  const headingId = useId();
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  return (
    <aside className={styles.panel} aria-labelledby={headingId}>
      <div className={styles.header}>
        <h2 id={headingId} ref={headingRef} tabIndex={-1} className={styles.heading}>
          Fast track chat
        </h2>
        <button type="button" className={styles.close} onClick={onClose}>
          Close chat panel
        </button>
      </div>
      <div className={styles.body}>
        {error ? (
          <p role="alert" className={styles.message}>
            {error}
          </p>
        ) : directLine ? (
          <ReactWebChat directLine={directLine} store={store ?? undefined} />
        ) : (
          <p className={styles.message}>Connecting to Copilot…</p>
        )}
      </div>
    </aside>
  );
}

export default ChatPanel;
