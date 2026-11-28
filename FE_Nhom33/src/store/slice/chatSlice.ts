import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type {
  ReceiveMsgGetChatRoomPayload,
  ReceiveMsgGetUserListPayload,
} from "@/socket/types/WebsocketReceivePayload";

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

const toTimestamp = (value?: string): number => {
  if (!value) return 0;
  const time = new Date(value).getTime();
  return Number.isNaN(time) ? 0 : time;
};

const isDuplicateMessage = (list: ChatMessage[], message: ChatMessage): boolean =>
  list.some((item) => {
    if (item.id !== 0 && message.id !== 0) {
      return item.id === message.id;
    }
    return item.createAt === message.createAt && item.mes === message.mes;
  });

const readStoredTarget = (): ChatTarget | null => {
  try {
    const raw = localStorage.getItem("current_chat_target");
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ChatTarget> | null;
    if (!parsed || typeof parsed.name !== "string" || !parsed.name) return null;
    return {
      name: parsed.name,
      type: parsed.type === 1 ? 1 : 0,
      actionTime: parsed.actionTime,
      memberCount: parsed.memberCount,
    };
  } catch {
    return null;
  }
};

const persistTarget = (target: ChatTarget | null) => {
  try {
    if (target) localStorage.setItem("current_chat_target", JSON.stringify(target));
    else localStorage.removeItem("current_chat_target");
  } catch {
    // localStorage có thể không khả dụng (private mode)
  }
};

interface ChatState {
  userList: ChatTarget[];
  currentTarget: ChatTarget | null;
  peopleHistory: Record<string, ChatMessage[]>;
  roomHistory: Record<string, RoomData>;
  onlineUsers: Record<string, boolean>;
  currentViewAttachment: { state: boolean; index: number };
  openCreateRoom: boolean;
  openJoinRoom: boolean;
  loadingUserList: boolean;
  loadingMessages: boolean;
  error: string | null;
}

type RoomHistoryPayload = Omit<
  ReceiveMsgGetChatRoomPayload,
  "userList" | "chatData"
> & {
  userList?: RoomMember[];
  user?: RoomMember[];
  chatData?: ChatMessage[];
  chatMess?: ChatMessage[];
};

const initialState: ChatState = {
  userList: [],
  currentTarget: readStoredTarget(),
  peopleHistory: {},
  roomHistory: {},
  onlineUsers: {},
  currentViewAttachment: { state: false, index: -1 },
  openCreateRoom: false,
  openJoinRoom: false,
  loadingUserList: false,
  loadingMessages: false,
  error: null,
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
    setUserList(state, action: PayloadAction<ChatTarget[]>) {
      const sorted = [...action.payload].sort(
        (a, b) => toTimestamp(b.actionTime) - toTimestamp(a.actionTime)
      );
      state.userList = sorted;
      state.loadingUserList = false;
      state.error = null;
      if (!state.currentTarget && sorted.length > 0) {
        state.currentTarget = sorted[0];
        persistTarget(state.currentTarget);
      }
    },
    setCurrentTarget(state, action: PayloadAction<ChatTarget | null>) {
      state.currentTarget = action.payload;
      persistTarget(action.payload);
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
      persistTarget(state.currentTarget);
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
        persistTarget(state.currentTarget);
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
      const existing = state.peopleHistory[action.payload.targetName] ?? [];
      const source = action.payload.messages.length > 0 ? action.payload.messages : existing;
      const sorted = [...source].sort((a, b) => a.id - b.id);
      state.peopleHistory[action.payload.targetName] = sorted;
      state.loadingMessages = false;
    },
    setRoomHistory(state, action: PayloadAction<RoomData>) {
      const existing = state.roomHistory[action.payload.name]?.messages ?? [];
      const source = action.payload.messages.length > 0 ? action.payload.messages : existing;
      const sorted = [...source].sort((a, b) => a.id - b.id);
      state.roomHistory[action.payload.name] = {
        ...action.payload,
        messages: sorted,
      };
      state.loadingMessages = false;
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

      if (type === 1) {
        const room = state.roomHistory[targetName];
        if (room) {
          if (!isDuplicateMessage(room.messages, message)) {
            room.messages.push(message);
          }
        } else {
          state.roomHistory[targetName] = {
            name: targetName,
            members: [],
            messages: [message],
          };
        }
      } else {
        const list = state.peopleHistory[targetName] ?? [];
        if (!isDuplicateMessage(list, message)) {
          list.push(message);
          state.peopleHistory[targetName] = list;
        }
      }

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
    addRoomMember(
      state,
      action: PayloadAction<{ roomName: string; member: RoomMember }>
    ) {
      const room = state.roomHistory[action.payload.roomName];
      if (!room) return;
      const exists = room.members.some(
        (member) => member.name.toLowerCase() === action.payload.member.name.toLowerCase()
      );
      if (exists) return;
      room.members.push(action.payload.member);
      const target = state.userList.find(
        (item) => item.type === 1 && item.name === action.payload.roomName
      );
      if (target) target.memberCount = room.members.length;
    },
    setViewAttachmentIndex(
      state,
      action: PayloadAction<{ state: boolean; index: number }>
    ) {
      state.currentViewAttachment = action.payload;
    },
    setOpenCreateRoom(state, action: PayloadAction<boolean>) {
      state.openCreateRoom = action.payload;
    },
    setOpenJoinRoom(state, action: PayloadAction<boolean>) {
      state.openJoinRoom = action.payload;
    },
    addNewUserToSidebar(
      state,
      action: PayloadAction<ReceiveMsgGetUserListPayload>
    ) {
      const newUser = action.payload;
      const exists = state.userList.some(
        (user) => user.name.toLowerCase() === newUser.name.toLowerCase()
      );
      if (!exists) {
        state.userList = [
          {
            name: newUser.name,
            type: newUser.type === 1 ? 1 : 0,
            actionTime: newUser.actionTime,
          },
          ...state.userList,
        ];
      }
    },
    setCurrentChatTarget(
      state,
      action: PayloadAction<{
        name: string;
        type: number;
        actionTime?: string;
        memberCount?: number;
      }>
    ) {
      state.currentTarget = {
        name: action.payload.name,
        type: action.payload.type === 1 ? 1 : 0,
        actionTime: action.payload.actionTime,
        memberCount: action.payload.memberCount,
      };
      persistTarget(state.currentTarget);
    },
    updateRoomHistory(state, action: PayloadAction<RoomHistoryPayload>) {
      const payload = action.payload;
      const members: RoomMember[] = payload.userList ?? payload.user ?? [];
      const messages: ChatMessage[] = [
        ...(payload.chatData ?? payload.chatMess ?? []),
      ].sort((a, b) => a.id - b.id);
      state.roomHistory[payload.name] = {
        name: payload.name,
        own: payload.own,
        members,
        messages,
      };
      const target = state.userList.find(
        (item) => item.type === 1 && item.name === payload.name
      );
      if (target) target.memberCount = members.length;
      state.loadingMessages = false;
      state.error = null;
    },
    resetChatState() {
      persistTarget(null);
      return { ...initialState, currentTarget: null };
    },
  },
});

export const {
  setLoadingUserList,
  setLoadingMessages,
  setChatError,
  setUserList,
  setCurrentTarget,
  openOrAddChatTarget,
  removeChatTarget,
  setPeopleHistory,
  setRoomHistory,
  addIncomingMessage,
  setUserOnlineStatus,
  addRoomMember,
  setViewAttachmentIndex,
  setOpenCreateRoom,
  setOpenJoinRoom,
  addNewUserToSidebar,
  setCurrentChatTarget,
  updateRoomHistory,
  resetChatState,
} = chatSlice.actions;

export default chatSlice.reducer;
