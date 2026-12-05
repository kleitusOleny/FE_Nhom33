import { useCallback, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { WebsocketInstance } from "@/socket/WebsocketInstance";
import { WebSocketEvent } from "@/socket/types/WebSoketMessage";
import { chatSocketService } from "@/services/chatSocketService";
import { logout } from "@/store/slice/authSlice";
import { toast } from "@/utils/toast";
import { playNotificationSound } from "@/utils/notificationSound";
import {
  conversationKey,
  isConversationMuted,
  isNotificationSoundEnabled,
} from "@/store/slice/unreadSlice";
import {
  addIncomingMessage, resetChatState, setChatError, setCurrentTarget, setPeopleHistory, setRoomHistory, setUserList, setUserOnlineStatus,
  type ChatMessage, type ChatTarget,
} from "@/store/slice/chatSlice";
import {
  setConnected,
  setErrorMessage,
  setReconnecting,
} from "@/redux/slices/socketSlice";

import type { AppDispatch, RootState } from "@/store/store";

export function useChatSocket(enabled: boolean) {
  const navigate = useNavigate();
  const dispatch = useDispatch<AppDispatch>();
  const currentTarget = useSelector(
    (state: RootState) => state.chat.currentTarget
  );

  const currentTargetRef = useRef<ChatTarget | null>(currentTarget);
  const onlineCheckQueueRef = useRef<string[]>([]);

  useEffect(() => {
    currentTargetRef.current = currentTarget;
  }, [currentTarget]);

  const enqueueOnlineCheck = useCallback((username: string) => {
    const queue = onlineCheckQueueRef.current;
    if (!username || queue.includes(username)) return;
    queue.push(username);
    if (queue.length === 1) {
      chatSocketService.checkUserOnline(username);
    }
  }, []);

  useEffect(() => {
    if (!enabled) return;

    const ws = WebsocketInstance.getInstance();
    const myUsername = (localStorage.getItem("username") || "").trim();

    ws.onInitConnection = () => {
      dispatch(setConnected(true));
      dispatch(setReconnecting(false));
      dispatch(setErrorMessage(null));
    };

    ws.onConnectionLost = () => {
      dispatch(setConnected(false));
      dispatch(setReconnecting(true));
      toast.reconnect("Mất kết nối máy chủ, đang kết nối lại...");
    };

    ws.onServerError = () => {
      dispatch(setErrorMessage("Không thể kết nối tới máy chủ chat."));
    };

    const unsubUserList = ws.subscribe(WebSocketEvent.GET_USER_LIST, (res) => {
      if (res.status === "success") {
        const mapped: ChatTarget[] = res.data.map((item) => ({
          name: item.name,
          type: item.type === 1 ? 1 : 0,
          actionTime: item.actionTime,
        }));
        dispatch(setUserList(mapped));
        mapped
          .filter((item) => item.type === 0)
          .forEach((item) => enqueueOnlineCheck(item.name));
      } else {
        dispatch(setChatError(res.mes));
      }
    });

    const unsubCheckOnline = ws.subscribe(
      WebSocketEvent.CHECK_USER_ONLINE,
      (res) => {
        const username = onlineCheckQueueRef.current.shift();
        if (res.status === "success" && username) {
          dispatch(setUserOnlineStatus({ username, status: res.data.status }));
        }
        const nextUser = onlineCheckQueueRef.current[0];
        if (nextUser) {
          chatSocketService.checkUserOnline(nextUser);
        }
      }
    );

    const unsubPeopleHistory = ws.subscribe(
      WebSocketEvent.GET_PEOPLE_CHAT_MES,
      (res) => {
        if (res.status === "success") {
          const list = Array.isArray(res.data) ? res.data : [];
          let targetName = currentTargetRef.current?.name || "";
          if (list.length > 0 && myUsername) {
            const first = list[0];
            targetName = first.name === myUsername ? first.to : first.name;
          }
          if (targetName) {
            dispatch(setPeopleHistory({ targetName, messages: list }));
          }
        } else {
          dispatch(setChatError(res.mes));
        }
      }
    );

    const unsubRoomHistory = ws.subscribe(
      WebSocketEvent.GET_ROOM_CHAT_MES,
      (res) => {
        if (res.status === "success") {
          const raw = res.data as unknown as {
            name: string;
            own?: string;
            userList?: { id: number; name: string }[];
            user?: { id: number; name: string }[];
            chatData?: ChatMessage[];
            chatMess?: ChatMessage[];
          };
          const serverMembers = raw.userList ?? raw.user ?? [];
          const messages = raw.chatData ?? raw.chatMess ?? [];
          const memberNames = new Set<string>(
            serverMembers.map((m) => m.name).filter(Boolean)
          );
          if (raw.own) memberNames.add(raw.own);
          messages.forEach((m) => {
            if (m.name) memberNames.add(m.name);
          });
          const members =
            serverMembers.length > 0
              ? serverMembers
              : Array.from(memberNames).map((name, idx) => ({
                  id: idx + 1,
                  name,
                }));

          dispatch(
            setRoomHistory({
              name: raw.name,
              own: raw.own,
              members,
              messages,
            })
          );
        } else {
          dispatch(setChatError(res.mes));
        }
      }
    );

    const unsubSendChat = ws.subscribe(
      WebSocketEvent.SEND_CHAT_TO_PEOPLE,
      (res) => {
        if (res.status === "success") {
          const raw = res.data as unknown as ChatMessage & {
            to?: string;
            type?: number;
          };
          if (raw.name === myUsername) return;
          const msgType: 0 | 1 = raw.type === 1 ? 1 : 0;
          const targetName =
            msgType === 1
              ? raw.to || ""
              : raw.name === myUsername
                ? raw.to || ""
                : raw.name;
          if (targetName) {
            dispatch(
              addIncomingMessage({
                targetName,
                type: msgType,
                message: {
                  ...raw,
                  id: raw.id ?? Date.now(),
                  createAt: raw.createAt ?? new Date().toISOString(),
                },
              })
            );
            if (raw.name && raw.name !== myUsername) {
              toast.info(`Tin nhắn mới từ ${raw.name}`);

              const key = conversationKey(msgType, targetName);
              const isActiveConversation =
                currentTargetRef.current?.name === targetName &&
                currentTargetRef.current?.type === msgType;
              const shouldPlay =
                isNotificationSoundEnabled() &&
                !isConversationMuted(key) &&
                (document.hidden || !isActiveConversation);

              if (shouldPlay) playNotificationSound();
            }
          }
        } else {
          dispatch(setChatError(res.mes));
        }
      }
    );

    const unsubReLogin = ws.subscribe(WebSocketEvent.RE_LOGIN, (res) => {
      if (res.status === "success") {
        localStorage.setItem("re_login_code", res.data.RE_LOGIN_CODE);
        chatSocketService.fetchUserList();
      } else {
        localStorage.removeItem("username");
        localStorage.removeItem("re_login_code");
        dispatch(setCurrentTarget(null));
        navigate("/login");
      }
    });

    const unsubLogout = ws.subscribe(WebSocketEvent.LOGOUT, (res) => {
      if (res.status === "success") {
        dispatch(logout());
        dispatch(resetChatState());
        navigate("/login");
      }
    });

    const unsubAuth = ws.subscribe("AUTH" as WebSocketEvent, () => {
      const user = localStorage.getItem("username");
      const code = localStorage.getItem("re_login_code");
      if (user && code) {
        toast.reconnect("Đang kết nối lại máy chủ chat...");
        chatSocketService.reLogin(user, code);
      } else {
        navigate("/login");
      }
    });

    chatSocketService.fetchUserList();

    return () => {
      ws.onInitConnection = undefined;
      ws.onConnectionLost = undefined;
      ws.onServerError = undefined;
      unsubUserList();
      unsubCheckOnline();
      unsubPeopleHistory();
      unsubRoomHistory();
      unsubSendChat();
      unsubReLogin();
      unsubLogout();
      unsubAuth();
    };
  }, [dispatch, enabled, enqueueOnlineCheck, navigate]);

  const targetName = currentTarget?.name;
  const targetType = currentTarget?.type;

  useEffect(() => {
    if (!enabled || !targetName || targetType === undefined) return;
    chatSocketService.fetchChatHistory({ name: targetName, type: targetType }, 1);
    if (targetType === 0) {
      enqueueOnlineCheck(targetName);
    }
  }, [targetName, targetType, enabled, enqueueOnlineCheck]);
}
