import { useCallback, useEffect, useRef, useState } from 'react';
import { createDirectLine } from 'botframework-webchat';
import { getChatToken, refreshChatToken } from '../api/chat';

/** Fraction of the token lifetime after which the token is refreshed. */
export const TOKEN_REFRESH_RATIO = 0.8;
/** Never schedule a refresh sooner than this. */
export const MIN_REFRESH_DELAY_MS = 5_000;
export const MS_PER_SECOND = 1_000;

/** User-facing, non-technical message ready to render inside role="alert". */
export const CHAT_CONNECTION_ERROR_MESSAGE =
  'The chat connection was interrupted. We are trying to reconnect. If chat does not come back, select Retry.';

export type DirectLineConnection = ReturnType<typeof createDirectLine>;
export type DirectLineStatus = 'connecting' | 'connected' | 'reconnecting' | 'error';

export interface UseDirectLineOptions {
  conversationId?: string;
  watermark?: string;
  onConversationId?: (conversationId: string) => void;
}

export interface UseDirectLineResult {
  connection: DirectLineConnection | null;
  status: DirectLineStatus;
  conversationId: string | null;
  error: string | null;
  retry: () => void;
}

interface ReconnectableConnection {
  reconnect: (conversation: { conversationId: string; token: string }) => void;
}

interface ConnectionOptions {
  token: string;
  conversationId?: string;
  watermark?: string;
}

function supportsReconnect(
  connection: DirectLineConnection,
): connection is DirectLineConnection & ReconnectableConnection {
  return typeof (connection as unknown as Partial<ReconnectableConnection>).reconnect === 'function';
}

function endConnection(connection: DirectLineConnection): void {
  const endable = connection as unknown as { end?: () => void };
  if (typeof endable.end === 'function') {
    try {
      endable.end();
    } catch {
      // Ending an already closed connection is harmless.
    }
  }
}

function readWatermark(connection: DirectLineConnection): string | undefined {
  const value = (connection as unknown as { watermark?: unknown }).watermark;
  return typeof value === 'string' && value.length > 0 ? value : undefined;
}

function openConnection(options: ConnectionOptions): DirectLineConnection {
  const directLineOptions: ConnectionOptions = { token: options.token };
  if (options.conversationId) directLineOptions.conversationId = options.conversationId;
  if (options.watermark) directLineOptions.watermark = options.watermark;
  return createDirectLine(directLineOptions);
}

const NOOP = (): void => undefined;

export function useDirectLine(options: UseDirectLineOptions = {}): UseDirectLineResult {
  const initialRef = useRef({ conversationId: options.conversationId, watermark: options.watermark });
  const onConversationIdRef = useRef(options.onConversationId);
  const retryRef = useRef<() => void>(NOOP);

  const [connection, setConnection] = useState<DirectLineConnection | null>(null);
  const [status, setStatus] = useState<DirectLineStatus>('connecting');
  const [conversationId, setConversationId] = useState<string | null>(
    options.conversationId ?? null,
  );
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    onConversationIdRef.current = options.onConversationId;
  });

  useEffect(() => {
    let disposed = false;
    let connecting = false;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let current: DirectLineConnection | null = null;
    let token: string | null = null;
    let activeConversationId = initialRef.current.conversationId;
    let watermark = initialRef.current.watermark;
    let notifiedConversationId: string | undefined;

    function clearTimer(): void {
      if (timer !== null) {
        clearTimeout(timer);
        timer = null;
      }
    }

    function publishConversationId(id: string): void {
      setConversationId(id);
      if (id !== notifiedConversationId) {
        notifiedConversationId = id;
        onConversationIdRef.current?.(id);
      }
    }

    function scheduleRefresh(expiresInSeconds: number, obtainedAt: number): void {
      clearTimer();
      const target = expiresInSeconds * MS_PER_SECOND * TOKEN_REFRESH_RATIO;
      const elapsed = Date.now() - obtainedAt;
      const delay = Math.max(MIN_REFRESH_DELAY_MS, target - elapsed);
      timer = setTimeout(() => {
        timer = null;
        void refresh();
      }, delay);
    }

    function fail(): void {
      setError(CHAT_CONNECTION_ERROR_MESSAGE);
      setStatus('error');
    }

    async function connect(): Promise<void> {
      if (disposed || connecting) return;
      connecting = true;
      clearTimer();
      setStatus(current ? 'reconnecting' : 'connecting');

      let response;
      try {
        response = await getChatToken();
      } catch {
        connecting = false;
        if (!disposed) fail();
        return;
      }
      connecting = false;
      if (disposed) return;

      const obtainedAt = Date.now();
      const previous = current;
      if (previous) {
        watermark = readWatermark(previous) ?? watermark;
        endConnection(previous);
        current = null;
      }

      let next: DirectLineConnection;
      try {
        next = openConnection({
          token: response.token,
          conversationId: activeConversationId,
          watermark,
        });
      } catch {
        fail();
        return;
      }

      current = next;
      token = response.token;
      activeConversationId = activeConversationId ?? response.conversationId;
      setConnection(next);
      setError(null);
      setStatus('connected');
      if (activeConversationId) publishConversationId(activeConversationId);
      scheduleRefresh(response.expires_in, obtainedAt);
    }

    async function refresh(): Promise<void> {
      if (disposed || !token || !current) return;
      const connectionAtStart = current;

      let response;
      try {
        response = await refreshChatToken(token);
      } catch {
        if (disposed) return;
        setError(CHAT_CONNECTION_ERROR_MESSAGE);
        setStatus('reconnecting');
        await connect();
        return;
      }
      if (disposed || current !== connectionAtStart) return;

      const obtainedAt = Date.now();
      token = response.token;

      if (activeConversationId && supportsReconnect(connectionAtStart)) {
        connectionAtStart.reconnect({ conversationId: activeConversationId, token: response.token });
      } else {
        watermark = readWatermark(connectionAtStart) ?? watermark;
        endConnection(connectionAtStart);
        try {
          const next = openConnection({
            token: response.token,
            conversationId: activeConversationId,
            watermark,
          });
          current = next;
          setConnection(next);
        } catch {
          current = null;
          fail();
          return;
        }
      }

      setStatus('connected');
      scheduleRefresh(response.expires_in, obtainedAt);
    }

    retryRef.current = () => {
      void connect();
    };
    void connect();

    return () => {
      disposed = true;
      clearTimer();
      if (current) endConnection(current);
      current = null;
      token = null;
    };
  }, []);

  const retry = useCallback(() => {
    retryRef.current();
  }, []);

  return { connection, status, conversationId, error, retry };
}
