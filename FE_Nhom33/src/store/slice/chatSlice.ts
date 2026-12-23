import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { UserProfile } from "@/types/Message";
import {
  extractProfilesFromMessages,
  loadCachedProfiles,
  saveCachedProfiles,
} from "@/utils/profileUtil";

export interface ChatTarget {
  name: string;
  type: 0 | 1;
  actionTime?: string;
  memberCount?: number;
}

export interface ChatMessage {
  id: number;
  name: string;
  to?: string;
  type?: number;
  mes: string;
  createAt: string;
}

export interface RoomMember {
  id: number;
  name: string;
}

export interface RoomData {
  name: string;
  own?: string;
  members: RoomMember[];
  messages: ChatMessage[];
}

const PINNED_STORAGE_KEY = "chat_pinned_v1";
const PINNED_CHATS_STORAGE_KEY = "chat_pinned_conversations_v1";

export interface PinnedMessage {
  id: number;
  name: string;
  mes: string;
  createAt: string;
}

const loadPinnedMessages = (): Record<string, PinnedMessage[]> => {
  try {
    const raw = localStorage.getItem(PINNED_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
};

const savePinnedMessages = (pinned: Record<string, PinnedMessage[]>) => {
  try {
    localStorage.setItem(PINNED_STORAGE_KEY, JSON.stringify(pinned));
  } catch {
    // Ignore storage quota errors
  }
};

const loadPinnedChats = (): string[] => {
  try {
    const raw = localStorage.getItem(PINNED_CHATS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const savePinnedChats = (pinned: string[]) => {
  try {
    localStorage.setItem(PINNED_CHATS_STORAGE_KEY, JSON.stringify(pinned));
  } catch {
    // Ignore storage quota errors
  }
};

interface ChatState {
  userList: ChatTarget[];
  currentTarget: ChatTarget | null;
  peopleHistory: Record<string, ChatMessage[]>;
  roomHistory: Record<string, RoomData>;
  onlineUsers: Record<string, boolean>;
  profiles: Record<string, UserProfile>;
  pinnedMessages: Record<string, PinnedMessage[]>;
  pinnedChats: string[];
  loadingUserList: boolean;
  loadingMessages: boolean;
  error: string | null;
  /** Track last fetched page per conversation for pagination */
  pageTracker: Record<string, { page: number; hasMore: boolean }>;
}

const initialState: ChatState = {
  userList: [],
  currentTarget: null,
  peopleHistory: {},
  roomHistory: {},
  onlineUsers: {},
  profiles: loadCachedProfiles(),
  pinnedMessages: loadPinnedMessages(),
  pinnedChats: loadPinnedChats(),
  loadingUserList: false,
  loadingMessages: false,
  error: null,
  pageTracker: {},
};

const mergeProfiles = (
  state: ChatState,
  extracted: Record<string, UserProfile>
) => {
  const entries = Object.entries(extracted);
  if (entries.length === 0) return;
  for (const [username, profile] of entries) {
    state.profiles[username] = { ...state.profiles[username], ...profile };
  }
  saveCachedProfiles(state.profiles);
};

const chatSlice = createSlice({
  name: "chat",
  initialState,
  reducers: {
    setLoadingUserList(state, action: PayloadAction<boolean>) {
      state.loadingUserList = action.payload;
    },
    setLoadingMessages(state, action: PayloadAction<boolean>) {
      state.loadingMessages = action.payload;
    },
    setChatError(state, action: PayloadAction<string | null>) {
      state.error = action.payload;
      state.loadingUserList = false;
      state.loadingMessages = false;
    },
    /** Prepend older messages to a conversation, deduplicating by message id */
    prependOlderMessages(
      state,
      action: PayloadAction<{
        targetName: string;
        type: 0 | 1;
        messages: ChatMessage[];
        hasMore: boolean;
      }>
    ) {
      const { targetName, type, messages, hasMore } = action.payload;
      if (!messages.length) {
        state.loadingMessages = false;
        return;
      }

      const key = `${type}-${targetName}`;
      const sorted = [...messages].sort((a, b) => a.id - b.id);

      // Dedupe by id against existing messages (same logic as addIncomingMessage)
      const existingIds = new Set<number>();
      if (type === 1) {
        const room = state.roomHistory[targetName];
        if (room) {
          room.messages.forEach((m) => existingIds.add(m.id));
          const newMessages = sorted.filter((m) => !existingIds.has(m.id));
          room.messages = [...newMessages, ...room.messages];
        }
      } else {
        const list = state.peopleHistory[targetName] ?? [];
        list.forEach((m) => existingIds.add(m.id));
        const newMessages = sorted.filter((m) => !existingIds.has(m.id));
        state.peopleHistory[targetName] = [...newMessages, ...list];
      }

      // Update page tracker
      const tracker = state.pageTracker[key] ?? { page: 1, hasMore: true };
      tracker.page += 1;
      tracker.hasMore = hasMore;
      state.pageTracker[key] = tracker;

      state.loadingMessages = false;
      mergeProfiles(state, extractProfilesFromMessages(sorted));
    },
    /** Initialize/reset page tracker for a conversation (called on conversation switch) */
    setPageTracker(
      state,
      action: PayloadAction<{ targetName: string; type: 0 | 1; page: number; hasMore: boolean }>
    ) {
      const { targetName, type, page, hasMore } = action.payload;
      const key = `${type}-${targetName}`;
      state.pageTracker[key] = { page, hasMore };
    },
    setUserList(state, action: PayloadAction<ChatTarget[]>) {
      state.userList = action.payload;
      state.loadingUserList = false;
      state.error = null;
      if (!state.currentTarget && action.payload.length > 0) {
        state.currentTarget = action.payload[0];
      }
    },
    setCurrentTarget(state, action: PayloadAction<ChatTarget | null>) {
      state.currentTarget = action.payload;
    },
    openOrAddChatTarget(state, action: PayloadAction<ChatTarget>) {
      const target = action.payload;
      const existing = state.userList.find(
        (c) =>
          c.type === target.type &&
          c.name.toLowerCase() === target.name.toLowerCase()
      );
      if (existing) {
        state.currentTarget = existing;
      } else {
        state.userList.unshift(target);
        state.currentTarget = target;
      }
    },
    removeChatTarget(
      state,
      action: PayloadAction<{ name: string; type: 0 | 1 }>
    ) {
      state.userList = state.userList.filter(
        (c) =>
          !(c.type === action.payload.type && c.name === action.payload.name)
      );
      if (
        state.currentTarget?.type === action.payload.type &&
        state.currentTarget.name === action.payload.name
      ) {
        state.currentTarget = state.userList[0] ?? null;
      }
      if (action.payload.type === 1) {
        delete state.roomHistory[action.payload.name];
      } else {
        delete state.peopleHistory[action.payload.name];
      }
    },
    setPeopleHistory(
      state,
      action: PayloadAction<{ targetName: string; messages: ChatMessage[] }>
    ) {
      const sorted = [...action.payload.messages].sort((a, b) => a.id - b.id);
      state.peopleHistory[action.payload.targetName] = sorted;
      state.loadingMessages = false;
      mergeProfiles(state, extractProfilesFromMessages(sorted));
    },
    setRoomHistory(state, action: PayloadAction<RoomData>) {
      const sorted = [...action.payload.messages].sort((a, b) => a.id - b.id);
      state.roomHistory[action.payload.name] = {
        ...action.payload,
        messages: sorted,
      };
      state.loadingMessages = false;
      mergeProfiles(state, extractProfilesFromMessages(sorted));
      const target = state.userList.find(
        (c) => c.type === 1 && c.name === action.payload.name
      );
      if (target) {
        target.memberCount = action.payload.members.length;
      }
      if (
        state.currentTarget?.type === 1 &&
        state.currentTarget.name === action.payload.name
      ) {
        state.currentTarget.memberCount = action.payload.members.length;
      }
    },
    addIncomingMessage(
      state,
      action: PayloadAction<{
        targetName: string;
        type: 0 | 1;
        message: ChatMessage;
      }>
    ) {
      const { targetName, type, message } = action.payload;

      const upsertMessage = (list: ChatMessage[]) => {
        const optimisticIdx =
          message.id > 0
            ? list.findIndex(
                (m) => m.id < 0 && m.name === message.name && m.mes === message.mes
              )
            : -1;
        if (optimisticIdx !== -1) {
          list[optimisticIdx] = message;
          return;
        }
        if (message.id > 0 && list.some((m) => m.id === message.id)) {
          return;
        }
        list.push(message);
      };

      if (type === 1) {
        const room = state.roomHistory[targetName];
        if (room) {
          upsertMessage(room.messages);
        } else {
          state.roomHistory[targetName] = {
            name: targetName,
            members: [],
            messages: [message],
          };
        }
      } else {
        const list = state.peopleHistory[targetName] ?? [];
        upsertMessage(list);
        state.peopleHistory[targetName] = list;
      }
      mergeProfiles(state, extractProfilesFromMessages([message]));

      const existing = state.userList.find(
        (c) => c.type === type && c.name === targetName
      );
      if (existing) {
        existing.actionTime = message.createAt;
      } else {
        state.userList.unshift({
          name: targetName,
          type,
          actionTime: message.createAt,
        });
      }
    },
    setUserOnlineStatus(
      state,
      action: PayloadAction<{ username: string; status: boolean }>
    ) {
      state.onlineUsers[action.payload.username] = action.payload.status;
    },
    setUserProfile(
      state,
      action: PayloadAction<{ username: string; profile: UserProfile }>
    ) {
      state.profiles[action.payload.username] = action.payload.profile;
      saveCachedProfiles(state.profiles);
    },
    togglePinMessage(
      state,
      action: PayloadAction<{ key: string; message: PinnedMessage }>
    ) {
      const { key, message } = action.payload;
      const list = state.pinnedMessages[key] ?? [];
      const exists = list.some((m) => m.id === message.id);
      state.pinnedMessages[key] = exists
        ? list.filter((m) => m.id !== message.id)
        : [message, ...list];
      savePinnedMessages(state.pinnedMessages);
    },
    unpinMessage(
      state,
      action: PayloadAction<{ key: string; messageId: number }>
    ) {
      const { key, messageId } = action.payload;
      const list = state.pinnedMessages[key];
      if (!list) return;
      state.pinnedMessages[key] = list.filter((m) => m.id !== messageId);
      savePinnedMessages(state.pinnedMessages);
    },
    togglePinChat(
      state,
      action: PayloadAction<{ name: string; type: 0 | 1 }>
    ) {
      const key = `${action.payload.type}-${action.payload.name}`;
      const exists = state.pinnedChats.includes(key);
      state.pinnedChats = exists
        ? state.pinnedChats.filter((k) => k !== key)
        : [key, ...state.pinnedChats];
      savePinnedChats(state.pinnedChats);
    },
    resetChatState() {
      return {
        ...initialState,
        profiles: loadCachedProfiles(),
        pinnedMessages: loadPinnedMessages(),
        pinnedChats: loadPinnedChats(),
      };
    },
  },
});

export const {
  setLoadingUserList,
  setLoadingMessages,
  setChatError,
  prependOlderMessages,
  setPageTracker,
  setUserList,
  setCurrentTarget,
  openOrAddChatTarget,
  removeChatTarget,
  setPeopleHistory,
  setRoomHistory,
  addIncomingMessage,
  setUserOnlineStatus,
  setUserProfile,
  togglePinMessage,
  unpinMessage,
  togglePinChat,
  resetChatState,
} = chatSlice.actions;

export default chatSlice.reducer;
