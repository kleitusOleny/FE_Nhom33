const KEY = "chat_saved_messages_v1";
export const SAVED_EVENT = "chat:saved-messages-changed";

export interface SavedMessage {
  key: string;
  messageId: number;
  name: string;
  preview: string;
  createAt: string;
  conversationName: string;
}

const load = (): SavedMessage[] => {
  try {
    const parsed = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is SavedMessage =>
        Boolean(item) &&
        typeof item.key === "string" &&
        typeof item.messageId === "number" &&
        typeof item.preview === "string"
    );
  } catch {
    return [];
  }
};

const save = (items: SavedMessage[]) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(items));
  } catch {
    // bỏ qua lỗi dung lượng
  }
  window.dispatchEvent(new Event(SAVED_EVENT));
};

export const isMessageSaved = (key: string, messageId: number) =>
  load().some((item) => item.key === key && item.messageId === messageId);

export const listSavedMessages = (): SavedMessage[] => load();

/** Bật/tắt lưu một tin nhắn; trả về true nếu tin nhắn đang được lưu. */
export const toggleSavedMessage = (message: SavedMessage): boolean => {
  const all = load();
  const existing = all.find(
    (item) => item.key === message.key && item.messageId === message.messageId
  );

  if (existing) {
    save(all.filter((item) => item !== existing));
    return false;
  }

  save([message, ...all].slice(0, 200));
  return true;
};

export const subscribeSavedMessages = (listener: () => void) => {
  window.addEventListener(SAVED_EVENT, listener);
  return () => window.removeEventListener(SAVED_EVENT, listener);
};

/** Snapshot thô của localStorage, dùng cho useSyncExternalStore. */
export const getSavedMessagesSnapshot = () => {
  try {
    return localStorage.getItem(KEY) ?? "[]";
  } catch {
    return "[]";
  }
};

export const parseSavedMessagesSnapshot = (snapshot: string): SavedMessage[] => {
  try {
    const parsed = JSON.parse(snapshot || "[]");
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is SavedMessage =>
        Boolean(item) && typeof item.key === "string" && typeof item.messageId === "number"
    );
  } catch {
    return [];
  }
};
