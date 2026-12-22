import ReactWebChat from 'botframework-webchat';
import { useChat } from './useChat';
import styles from './ChatBubble.module.css';

const BUBBLE_WINDOW_ID = 'copilot-chat-bubble';

/** Floating chat bubble; hidden while the chat is shown in panel mode. */
export function ChatBubble() {
  const { mode, isOpen, toggle, directLine, store, error } = useChat();

  if (mode === 'panel') {
    return null;
  }

  return (
    <div className={styles.container}>
      {isOpen && (
        <section id={BUBBLE_WINDOW_ID} className={styles.window} aria-label="Copilot chat">
          {error ? (
            <p role="alert" className={styles.message}>
              {error}
            </p>
          ) : directLine ? (
            <ReactWebChat directLine={directLine} store={store ?? undefined} />
          ) : (
            <p className={styles.message}>Connecting to Copilot…</p>
          )}
        </section>
      )}
      <button
        type="button"
        className={styles.toggle}
        aria-expanded={isOpen}
        aria-controls={BUBBLE_WINDOW_ID}
        onClick={toggle}
      >
        {isOpen ? 'Close Copilot chat' : 'Open Copilot chat'}
      </button>
    </div>
  );
}

export default ChatBubble;
