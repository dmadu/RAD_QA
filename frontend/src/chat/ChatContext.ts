import { createContext, type RefObject } from 'react';
import type { createDirectLine, createStore } from 'botframework-webchat';

export type DirectLineConnection = ReturnType<typeof createDirectLine>;
export type WebChatStore = ReturnType<typeof createStore>;

/** Where the shared Copilot chat is shown. */
export type ChatMode = 'bubble' | 'panel';

export interface StartOrResumeOptions {
  mode: ChatMode;
  /** Element that gets focus back when the panel closes. */
  returnFocusRef?: RefObject<HTMLElement>;
}

export interface ClosePanelOptions {
  restoreFocus?: boolean;
}

export interface ChatContextValue {
  directLine: DirectLineConnection | null;
  store: WebChatStore | null;
  error: string | null;
  /** Bubble API (unchanged). */
  isOpen: boolean;
  open: () => void;
  close: () => void;
  toggle: () => void;
  /** Display mode API. */
  mode: ChatMode;
  startOrResume: (options: StartOrResumeOptions) => void;
  closePanel: (options?: ClosePanelOptions) => void;
}

export const ChatContext = createContext<ChatContextValue | null>(null);
