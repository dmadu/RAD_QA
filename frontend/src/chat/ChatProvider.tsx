import { useCallback, useMemo, useRef, useState, type ReactNode } from 'react';
import { ChatContext, type ChatContextValue, type ChatMode } from './ChatContext';
import { useDirectLine } from './useDirectLine';

interface ChatProviderProps {
  children: ReactNode;
}

export function ChatProvider({ children }: ChatProviderProps): JSX.Element {
  const { start, directLine, status, error } = useDirectLine();
  const [isOpen, setIsOpen] = useState(false);
  const [mode] = useState<ChatMode>('bubble');
  const startedRef = useRef(false);

  // Starts the connection once; never creates a duplicate.
  const ensureConnection = useCallback(() => {
    if (startedRef.current || directLine) return;
    startedRef.current = true;
    void start();
  }, [start, directLine]);

  const open = useCallback(() => {
    setIsOpen(true);
    ensureConnection();
  }, [ensureConnection]);

  const close = useCallback(() => {
    setIsOpen(false);
  }, []);

  const toggle = useCallback(() => {
    if (isOpen) close();
    else open();
  }, [isOpen, open, close]);

  const value = useMemo<ChatContextValue>(
    () => ({
      isOpen,
      mode,
      directLine,
      status,
      error,
      open,
      close,
      toggle,
      startOrResume: open,
    }),
    [isOpen, mode, directLine, status, error, open, close, toggle],
  );

  return <ChatContext.Provider value={value}>{children}</ChatContext.Provider>;
}
