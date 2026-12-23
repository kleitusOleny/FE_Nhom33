import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

const LAST_READ_KEY = "chat_last_read_v1";
const MUTED_KEY = "chat_muted_v1";
const SOUND_KEY = "chat_sound_enabled";

export interface UnreadState {
  /** key dạng `${type}-${name}` -> thời điểm đọc cuối (ISO) */
  lastRead: Record<string, string>;
  /** danh sách hội thoại đã tắt thông báo */
  muted: string[];
}

export const conversationKey = (type: number, name: string) => `${type}-${name}`;

const loadLastRead = (): Record<string, string> => {
  try {
    const raw = localStorage.getItem(LAST_READ_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
};

const loadMuted = (): string[] => {
  try {
    const raw = localStorage.getItem(MUTED_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((item) => typeof item === "string") : [];
  } catch {
    return [];
  }
};

const saveLastRead = (value: Record<string, string>) => {
  try {
    localStorage.setItem(LAST_READ_KEY, JSON.stringify(value));
  } catch {
    // bỏ qua lỗi dung lượng
  }
};

const saveMuted = (value: string[]) => {
  try {
    localStorage.setItem(MUTED_KEY, JSON.stringify(value));
  } catch {
    // bỏ qua lỗi dung lượng
  }
};

const initialState: UnreadState = {
  lastRead: loadLastRead(),
  muted: loadMuted(),
};

const unreadSlice = createSlice({
  name: "unread",
  initialState,
  reducers: {
    markRead(state, action: PayloadAction<{ key: string; at?: string }>) {
      state.lastRead[action.payload.key] = action.payload.at ?? new Date().toISOString();
      saveLastRead(state.lastRead);
    },
    /** Đánh dấu hội thoại là chưa đọc: set lastRead ngay trước tin nhắn mới nhất (hoặc xóa lastRead). */
    markUnread(state, action: PayloadAction<string>) {
      const key = action.payload;
      // Xóa lastRead để coi như chưa đọc toàn bộ
      delete state.lastRead[key];
      saveLastRead(state.lastRead);
    },
    /** Đánh dấu tất cả hội thoại là đã đọc (cập nhật lastRead = now cho tất cả keys trong userList). */
    markAllRead(state, action: PayloadAction<string[]>) {
      const now = new Date().toISOString();
      for (const key of action.payload) {
        state.lastRead[key] = now;
      }
      saveLastRead(state.lastRead);
    },
    toggleMuteConversation(state, action: PayloadAction<string>) {
      const key = action.payload;
      state.muted = state.muted.includes(key)
        ? state.muted.filter((item) => item !== key)
        : [key, ...state.muted];
      saveMuted(state.muted);
    },
    resetUnread() {
      return { lastRead: {}, muted: [] };
    },
  },
});

export const { markRead, markUnread, markAllRead, toggleMuteConversation, resetUnread } = unreadSlice.actions;
export default unreadSlice.reducer;

/** Trạng thái tắt thông báo, dùng được ngoài React (vd. trong useChatSocket). */
export const isConversationMuted = (key: string) => loadMuted().includes(key);

/** Bật/tắt âm thanh thông báo chung, lưu trên thiết bị. */
export const isNotificationSoundEnabled = () =>
  localStorage.getItem(SOUND_KEY) !== "false";

export const setNotificationSoundEnabled = (enabled: boolean) => {
  localStorage.setItem(SOUND_KEY, String(enabled));
};
