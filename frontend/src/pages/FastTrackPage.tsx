import { useEffect, useRef } from 'react';
import { useChat } from '../chat/useChat';
import styles from './FastTrackPage.module.css';

export function FastTrackPage() {
  const { startOrResume, closePanel } = useChat();
  const buttonRef = useRef<HTMLButtonElement>(null);

  // Close the panel when leaving the page; the button is gone, so no focus return.
  useEffect(() => () => closePanel({ restoreFocus: false }), [closePanel]);

  return (
    <section className={styles.page} aria-labelledby="fast-track-heading">
      <h1 id="fast-track-heading">Fast Track</h1>
      <p>Use the Copilot assistant to fast track your request.</p>
      <button
        ref={buttonRef}
        type="button"
        className={styles.start}
        onClick={() => startOrResume({ mode: 'panel', returnFocusRef: buttonRef })}
      >
        Start fast track
      </button>
    </section>
  );
}

export default FastTrackPage;
