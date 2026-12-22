/**
 * Session-scoped Copilot chat history.
 * Stores only conversation ID, latest watermark and activities, in sessionStorage only.
 * This is the only module that touches browser storage for chat.
 */

export const CHAT_HISTORY_STORAGE_KEY = 'rad.chat.history';
export const CHAT_HISTORY_VERSION = 1;

export interface ChatActivity {
  id: string;
  type: string;
  [key: string]: unknown;
}

export interface ChatHistory {
  conversationId: string | null;
  watermark: string | null;
  activities: ChatActivity[];
}

interface StoredChatHistory extends ChatHistory {
  version: number;
}

function getStorage(): Storage | null {
  try {
    return typeof window === 'undefined' ? null : window.sessionStorage;
  } catch {
    return null;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function isChatActivity(value: unknown): value is ChatActivity {
  return isRecord(value) && typeof value.id === 'string' && value.id !== '' && typeof value.type === 'string';
}

function isNullableString(value: unknown): value is string | null {
  return value === null || typeof value === 'string';
}

function dedupe(activities: ChatActivity[]): ChatActivity[] {
  const seen = new Set<string>();
  const result: ChatActivity[] = [];
  for (const activity of activities) {
    if (!seen.has(activity.id)) {
      seen.add(activity.id);
      result.push(activity);
    }
  }
  return result;
}

export function loadChatHistory(): ChatHistory | null {
  const storage = getStorage();
  if (!storage) return null;
  try {
    const raw = storage.getItem(CHAT_HISTORY_STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (
      !isRecord(parsed) ||
      parsed.version !== CHAT_HISTORY_VERSION ||
      !isNullableString(parsed.conversationId) ||
      !isNullableString(parsed.watermark) ||
      !Array.isArray(parsed.activities)
    ) {
      return null;
    }
    const activities = (parsed.activities as unknown[]).filter(isChatActivity);
    return {
      conversationId: parsed.conversationId,
      watermark: parsed.watermark,
      activities: dedupe(activities),
    };
  } catch {
    return null;
  }
}

export function saveChatHistory(history: ChatHistory): void {
  const storage = getStorage();
  if (!storage) return;
  const stored: StoredChatHistory = {
    version: CHAT_HISTORY_VERSION,
    conversationId: history.conversationId,
    watermark: history.watermark,
    activities: dedupe(history.activities.filter(isChatActivity)),
  };
  try {
    storage.setItem(CHAT_HISTORY_STORAGE_KEY, JSON.stringify(stored));
  } catch {
    // Quota or serialisation errors must never break the chat.
  }
}

function watermarkFromId(id: string): string | null {
  const index = id.lastIndexOf('|');
  if (index < 0) return null;
  const suffix = id.slice(index + 1);
  return /^\d+$/.test(suffix) ? String(Number(suffix)) : null;
}

function conversationIdOf(activity: ChatActivity): string | null {
  const conversation = activity.conversation;
  return isRecord(conversation) && typeof conversation.id === 'string' ? conversation.id : null;
}

export function appendActivity(activity: ChatActivity, watermark?: string | null): void {
  if (!isChatActivity(activity)) return;
  const current = loadChatHistory() ?? { conversationId: null, watermark: null, activities: [] };
  const nextWatermark = watermark ?? watermarkFromId(activity.id) ?? current.watermark;
  const exists = current.activities.some((a) => a.id === activity.id);
  saveChatHistory({
    conversationId: conversationIdOf(activity) ?? current.conversationId,
    watermark: nextWatermark,
    activities: exists ? current.activities : [...current.activities, activity],
  });
}

export function setChatConversationId(conversationId: string): void {
  const current = loadChatHistory();
  if (current?.conversationId === conversationId) return;
  saveChatHistory({
    conversationId,
    watermark: null,
    activities: current?.activities ?? [],
  });
}

export function clearChatHistory(): void {
  const storage = getStorage();
  if (!storage) return;
  try {
    storage.removeItem(CHAT_HISTORY_STORAGE_KEY);
  } catch {
    // Ignore storage errors.
  }
}
