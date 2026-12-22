import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from 'react';
import { ChatContext, type ChatContextValue, type ChatMode, type ClosePanelOptions, type StartOrResumeOptions } from './ChatContext';
import { useDirectLine } from './useDirectLine';
import { ChatPanel } from './ChatPanel';

/**
 * Open question (S67 4 - Fast Track): should "Start fast track" continue the
 * existing conversation or start a new conversation / Copilot topic?
 * Current decision: continue. The panel reuses the same Direct Line
 * connection, conversation ID and sessionStorage history. Change only here.
 */
export const FAST_TRACK_CONVERSATION_STRATEGY: 'continue' | 'new' = 'continue';

export const PANEL_BODY_ATTRIBUTE = 'chatPanel';

interface ChatProviderProps {
  children: ReactNode;
}

export function ChatProvider({ children }: ChatProviderProps) {
  // Single shared connection/store for both bubble and panel.
  const { directLine, store, error } = useDirectLine();
  const [isOpen, setIsOpen] = useState(false);
  const [mode, setMode] = useState<ChatMode>('bubble');
  const returnFocusRef = useRef<RefObject<HTMLElement> | null>(null);
  const focusPending = useRef(false);

  const open = useCallback(() => setIsOpen(true), []);
  const close = useCallback(() => setIsOpen(false), []);
  const toggle = useCallback(() => setIsOpen((v) => !v), []);

  const startOrResume = useCallback(({ mode: next, returnFocusRef: target }: StartOrResumeOptions) => {
    // See FAST_TRACK_CONVERSATION_STRATEGY: the only continue-vs-new branch.
    if (FAST_TRACK_CONVERSATION_STRATEGY === 'continue') {
      // Keep the current connection, conversation ID and history as they are.
    }
    returnFocusRef.current = target ?? null;
    setMode(next);
    setIsOpen(next === 'bubble');
  }, []);

  const closePanel = useCallback((options?: ClosePanelOptions) => {
    focusPending.current = options?.restoreFocus !== false;
    if (!focusPending.current) {
      returnFocusRef.current = null;
    }
    setMode('bubble');
    setIsOpen(false);
  }, []);

  useEffect(() => {
    const body = document.body;
    if (mode === 'panel') {
      body.dataset[PANEL_BODY_ATTRIBUTE] = 'open';
      return;
    }
    delete body.dataset[PANEL_BODY_ATTRIBUTE];
    if (focusPending.current) {
      focusPending.current = false;
      const el = returnFocusRef.current?.current;
      // Never focus a target that has unmounted.
      if (el && el.isConnected) {
        el.focus();
      }
      returnFocusRef.current = null;
    }
  }, [mode]);

  useEffect(
    () => () => {
      delete document.body.dataset[PANEL_BODY_ATTRIBUTE];
    },
    [],
  );

  const value = useMemo<ChatContextValue>(
    () => ({ directLine, store, error, isOpen, open, close, toggle, mode, startOrResume, closePanel }),
    [directLine, store, error, isOpen, open, close, toggle, mode, startOrResume, closePanel],
  );

  return (
    <ChatContext.Provider value={value}>
      {children}
      {mode === 'panel' && <ChatPanel onClose={() => closePanel()} />}
    </ChatContext.Provider>
  );
}

export default ChatProvider;
