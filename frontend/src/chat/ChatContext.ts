import { createContext } from 'react';
import type { useDirectLine } from './useDirectLine';

export type ChatMode = 'bubble' | 'panel';

type DirectLineState = ReturnType<typeof useDirectLine>;

export interface ChatContextValue {
  isOpen: boolean;
  mode: ChatMode;
  directLine: DirectLineState['directLine'];
  status: DirectLineState['status'];
  error: DirectLineState['error'];
  open: () => void;
  close: () => void;
  toggle: () => void;
  startOrResume: () => void;
}

export const ChatContext = createContext<ChatContextValue | null>(null);
