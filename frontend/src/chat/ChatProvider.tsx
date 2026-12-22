import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { saveConversationId } from '../api/me';
import { ChatContext, type ChatContextValue } from './ChatContext';
import { useDirectLine } from './useDirectLine';
import {
  appendActivity,
  isChatActivity,
  loadChatHistory,
  setChatConversationId,
  type ChatActivity,
} from './chatHistory';

type DirectLineInstance = NonNullable<ReturnType<typeof useDirectLine>['directLine']>;

interface Observer {
  next?: (value: unknown) => void;
  error?: (err: unknown) => void;
  complete?: () => void;
}

interface Subscription {
  unsubscribe: () => void;
}

interface SourceObservable {
  subscribe: (observer: Required<Observer>) => Subscription;
}

/**
 * Wraps a Direct Line instance so its activity$ first replays restored
 * session history, then live activities, de-duplicated by id. Live
 * activities are written to sessionStorage via chatHistory.ts.
 */
export function withChatHistory(directLine: DirectLineInstance, restored: ChatActivity[]): DirectLineInstance {
  const source = directLine.activity$ as unknown as SourceObservable;
  const activity$ = {
    subscribe(observerOrNext?: Observer | ((value: unknown) => void), error?: (err: unknown) => void, complete?: () => void) {
      const observer: Observer =
        typeof observerOrNext === 'function' ? { next: observerOrNext, error, complete } : observerOrNext ?? {};
      const seen = new Set<string>();
      let closed = false;
      for (const activity of restored) {
        seen.add(activity.id);
        observer.next?.(activity);
      }
      const inner = source.subscribe({
        next: (value: unknown) => {
          if (closed) return;
          if (isChatActivity(value)) {
            if (seen.has(value.id)) return;
            seen.add(value.id);
            appendActivity(value);
          }
          observer.next?.(value);
        },
        error: (err: unknown) => observer.error?.(err),
        complete: () => observer.complete?.(),
      });
      return {
        get closed() {
          return closed;
        },
        unsubscribe() {
          closed = true;
          inner.unsubscribe();
        },
      };
    },
  };
  const wrapped: object = Object.create(directLine as object);
  return Object.assign(wrapped, { activity$ }) as unknown as DirectLineInstance;
}

export interface ChatProviderProps {
  children?: ReactNode;
}

export function ChatProvider({ children }: ChatProviderProps) {
  const directLineState = useDirectLine();
  const { directLine, conversationId } = directLineState;
  const [isOpen, setIsOpen] = useState(false);
  const restoredRef = useRef<ChatActivity[] | null>(null);
  if (restoredRef.current === null) {
    restoredRef.current = loadChatHistory()?.activities ?? [];
  }
  const lastSavedIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (!conversationId || conversationId === lastSavedIdRef.current) return;
    lastSavedIdRef.current = conversationId;
    setChatConversationId(conversationId);
    saveConversationId(conversationId).catch(() => {
      // Non-fatal: chat keeps working. Never log tokens.
      console.warn('Failed to save chat conversation ID');
    });
  }, [conversationId]);

  const wrappedDirectLine = useMemo(
    () => (directLine ? withChatHistory(directLine, restoredRef.current ?? []) : directLine),
    [directLine],
  );

  const open = useCallback(() => setIsOpen(true), []);
  const close = useCallback(() => setIsOpen(false), []);
  const toggle = useCallback(() => setIsOpen((v) => !v), []);

  const value = useMemo(
    () =>
      ({
        ...directLineState,
        directLine: wrappedDirectLine,
        isOpen,
        open,
        close,
        toggle,
      }) as unknown as ChatContextValue,
    [directLineState, wrappedDirectLine, isOpen, open, close, toggle],
  );

  return <ChatContext.Provider value={value}>{children}</ChatContext.Provider>;
}

export default ChatProvider;
