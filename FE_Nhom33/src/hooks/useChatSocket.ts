import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { WebsocketInstance, type ConnectionState } from "@/socket/WebsocketInstance";
import { WebSocketEvent } from "@/socket/types/WebSoketMessage";
import { chatSocketService } from "@/services/chatSocketService";
import { logout } from "@/store/slice/authSlice";
import { toast } from "@/utils/toast";
import { playNotificationSound } from "@/utils/notificationSound";
import { showDesktopNotification, isQuietHours } from "@/utils/desktopNotification";
import {
  conversationKey,
  isConversationMuted,
  isNotificationSoundEnabled,
} from "@/store/slice/unreadSlice";
import {
  addIncomingMessage, prependOlderMessages, resetChatState, setChatError, setCurrentTarget, setLoadingMessages, setLoadingUserList, setPeopleHistory, setRoomHistory, setUserList, setUserOnlineStatus, setPageTracker,
  type ChatMessage, type ChatTarget,
} from "@/store/slice/chatSlice";
import {
  setConnected,
  setErrorMessage,
  setReconnecting,
} from "@/store/slice/socketSlice";

import type { AppDispatch, RootState } from "@/store/store";

/** Prefetch at most this many DM previews after login. */
const PREFETCH_LIMIT = 8;
/** Parallel history requests while prefetching. */
const PREFETCH_CONCURRENCY = 3;
/** Backstop for a dropped history response (loading must not stay stuck). */
const HISTORY_TIMEOUT_MS = 15000;
/** Spec LTFE: "lịch sử tin nhắn ... theo phân trang (50 tin/trang)". */
const HISTORY_PAGE_SIZE = 50;

type PendingHistory = {
  key: string;
  name: string;
  type: 0 | 1;
  page: number;
  prefetch: boolean;
};

/**
 * Page bookkeeping is shared across EVERY useChatSocket instance. The enabled
 * instance owns the subscribers, but a derived disabled instance (ChatInterface,
 * for fetchOlderMessages) is the one issuing page>1 requests. With per-instance
 * refs the enabled subscriber read its own (page 1) ref and overwrote history
 * with the page-2 empty list. One shared source fixes that.
 */
const requestedPageTracker = new Map<string, number>();
const pendingHistoryTracker: PendingHistory[] = [];
const historyTimerTracker = new Map<string, number>();

const resetHistoryTracking = () => {
  requestedPageTracker.clear();
  pendingHistoryTracker.length = 0;
  historyTimerTracker.forEach((timer) => window.clearTimeout(timer));
  historyTimerTracker.clear();
};

const getNotificationPreview = (rawMessage: string) => {
  if (!rawMessage) return "Bạn có tin nhắn mới";
  try {
    const parsed = JSON.parse(rawMessage) as {
      type?: string;
      content?: string;
      attachment?: unknown[];
    };
    if (parsed?.type === "sticker") return "Đã gửi một nhãn dán";
    if (typeof parsed?.content === "string" && parsed.content.trim()) {
      return parsed.content.length > 120
        ? `${parsed.content.slice(0, 120)}…`
        : parsed.content;
    }
    if (Array.isArray(parsed?.attachment) && parsed.attachment.length > 0) {
      return "Đã gửi tệp đính kèm";
    }
  } catch {
    return rawMessage.length > 120 ? `${rawMessage.slice(0, 120)}…` : rawMessage;
  }
  return "Bạn có tin nhắn mới";
};

export function useChatSocket(enabled: boolean) {
  const navigate = useNavigate();
  const dispatch = useDispatch<AppDispatch>();
  const currentTarget = useSelector(
    (state: RootState) => state.chat.currentTarget
  );

  const currentTargetRef = useRef<ChatTarget | null>(currentTarget);
  const onlineCheckQueueRef = useRef<string[]>([]);
  const prefetchQueueRef = useRef<ChatTarget[]>([]);
  const prefetchInFlightRef = useRef(0);
  const peopleHistory = useSelector(
    (state: RootState) => state.chat.peopleHistory
  );
  const peopleHistoryRef = useRef<Record<string, ChatMessage[]>>(peopleHistory);
  const [connectionState, setConnectionState] = useState<ConnectionState>("offline");

  useEffect(() => {
    currentTargetRef.current = currentTarget;
  }, [currentTarget]);

  useEffect(() => {
    peopleHistoryRef.current = peopleHistory;
  }, [peopleHistory]);

  /** Send a history request and track it so previews and the loading flag stay in sync. */
  const requestChatHistory = useCallback(
    (target: ChatTarget, page = 1, prefetch = false) => {
      const key = `${target.type}-${target.name}`;
      requestedPageTracker.set(key, page);
      const existingIdx = pendingHistoryTracker.findIndex((p) => p.key === key);
      if (existingIdx !== -1) pendingHistoryTracker.splice(existingIdx, 1);
      pendingHistoryTracker.push({
        key,
        name: target.name,
        type: target.type,
        page,
        prefetch,
      });
      window.clearTimeout(historyTimerTracker.get(key));
      historyTimerTracker.set(
        key,
        window.setTimeout(() => {
          historyTimerTracker.delete(key);
          const idx = pendingHistoryTracker.findIndex((p) => p.key === key);
          if (idx !== -1) pendingHistoryTracker.splice(idx, 1);
          dispatch(setLoadingMessages(false));
        }, HISTORY_TIMEOUT_MS)
      );
      dispatch(setLoadingMessages(true));
      chatSocketService.fetchChatHistory(target, page);
    },
    [dispatch]
  );

  const refreshUserList = useCallback(() => {
    dispatch(setLoadingUserList(true));
    chatSocketService.fetchUserList();
  }, [dispatch]);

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
      // Failure path: never leave the UI stuck on a loading state.
      dispatch(setLoadingUserList(false));
      dispatch(setLoadingMessages(false));
      toast.reconnect("Mất kết nối máy chủ, đang kết nối lại...");
    };

    ws.onServerError = () => {
      dispatch(setErrorMessage("Không thể kết nối tới máy chủ chat."));
    };

    const unsubConnState = ws.subscribeConnectionState(setConnectionState);

    // Subscribe to parse errors (lightweight notification)
    const unsubParseError = ws.subscribeParseError((error) => {
      console.error("Malformed WebSocket message:", error);
    });

    /** Remove the oldest pending request of a type (used when a response carries no name). */
    const takePending = (type: 0 | 1) => {
      const idx = pendingHistoryTracker.findIndex((p) => p.type === type);
      if (idx === -1) return undefined;
      const [entry] = pendingHistoryTracker.splice(idx, 1);
      window.clearTimeout(historyTimerTracker.get(entry.key));
      historyTimerTracker.delete(entry.key);
      return entry;
    };

    /** Drain the prefetch queue with small concurrency so the socket is not hammered. */
    const runPrefetch = () => {
      while (
        prefetchInFlightRef.current < PREFETCH_CONCURRENCY &&
        prefetchQueueRef.current.length > 0
      ) {
        const target = prefetchQueueRef.current.shift();
        if (!target) break;
        if (requestedPageTracker.get(`0-${target.name}`) !== undefined) {
          continue;
        }
        prefetchInFlightRef.current += 1;
        requestChatHistory(target, 1, true);
      }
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

        // Preload first-page DM previews (+ profiles, unread) so the list is not blank.
        const activeKey = currentTargetRef.current
          ? `${currentTargetRef.current.type}-${currentTargetRef.current.name}`
          : mapped[0]
            ? `${mapped[0].type}-${mapped[0].name}`
            : "";
        prefetchQueueRef.current = mapped
          .filter((item) => item.type === 0)
          .filter((item) => `0-${item.name}` !== activeKey)
          .filter((item) => !peopleHistoryRef.current[item.name]?.length)
          .filter(
            (item) => requestedPageTracker.get(`0-${item.name}`) === undefined
          )
          .slice(0, PREFETCH_LIMIT);
        runPrefetch();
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
          let entryIdx = -1;
          let targetName = "";
          if (list.length > 0 && myUsername) {
            const first = list[0];
            targetName = first.name === myUsername ? first.to || "" : first.name;
            entryIdx = pendingHistoryTracker.findIndex(
              (p) => p.type === 0 && p.name === targetName
            );
          } else {
            // Empty history carries no sender info: fall back to the oldest DM request.
            entryIdx = pendingHistoryTracker.findIndex((p) => p.type === 0);
            if (entryIdx !== -1) {
              targetName = pendingHistoryTracker[entryIdx].name;
            }
          }
          if (!targetName) return; // Stray response, nothing to apply.

          const entry =
            entryIdx !== -1
              ? pendingHistoryTracker.splice(entryIdx, 1)[0]
              : undefined;
          if (entry) {
            window.clearTimeout(historyTimerTracker.get(entry.key));
            historyTimerTracker.delete(entry.key);
          }

          const key = `0-${targetName}`;
          const page = entry?.page ?? requestedPageTracker.get(key) ?? 1;
          // A prefetch must never clobber a page the user already loaded/paged.
          const stalePrefetch =
            Boolean(entry?.prefetch) &&
            ((peopleHistoryRef.current[targetName]?.length ?? 0) > 0 ||
              (requestedPageTracker.get(key) ?? 1) > 1);

          if (page === 1) {
            if (!stalePrefetch) {
              dispatch(setPeopleHistory({ targetName, messages: list }));
              dispatch(
                setPageTracker({
                  targetName,
                  type: 0,
                  page: 1,
                  hasMore: list.length >= HISTORY_PAGE_SIZE,
                })
              );
            }
            dispatch(setLoadingMessages(false));
          } else if (list.length === 0) {
            // Hard guard: a page>1 empty result must never wipe history; stop paging.
            dispatch(
              setPageTracker({ targetName, type: 0, page, hasMore: false })
            );
            dispatch(setLoadingMessages(false));
          } else {
            dispatch(
              prependOlderMessages({
                targetName,
                type: 0,
                messages: list,
                hasMore: list.length >= HISTORY_PAGE_SIZE,
              })
            );
          }

          if (entry?.prefetch) {
            prefetchInFlightRef.current = Math.max(
              0,
              prefetchInFlightRef.current - 1
            );
            runPrefetch();
          }
        } else {
          const failed = takePending(0);
          if (failed?.prefetch) {
            // Background prefetch failure is silent: keep the user's chat untouched.
            prefetchInFlightRef.current = Math.max(
              0,
              prefetchInFlightRef.current - 1
            );
            runPrefetch();
            dispatch(setLoadingMessages(false));
          } else {
            dispatch(setChatError(res.mes));
          }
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

          const targetName = raw.name;
          const key = `1-${targetName}`;
          const entryIdx = pendingHistoryTracker.findIndex(
            (p) => p.key === key
          );
          if (entryIdx !== -1) {
            pendingHistoryTracker.splice(entryIdx, 1);
            window.clearTimeout(historyTimerTracker.get(key));
            historyTimerTracker.delete(key);
          }
          const page = requestedPageTracker.get(key) ?? 1;
          if (page === 1) {
            dispatch(
              setRoomHistory({
                name: targetName,
                own: raw.own,
                members,
                messages,
              })
            );
            dispatch(setPageTracker({ targetName, type: 1, page: 1, hasMore: messages.length >= HISTORY_PAGE_SIZE }));
          } else if (messages.length === 0) {
            // Hard guard: a page>1 empty result must never wipe the room; stop paging.
            dispatch(setPageTracker({ targetName, type: 1, page, hasMore: false }));
            dispatch(setLoadingMessages(false));
          } else {
            dispatch(prependOlderMessages({ targetName, type: 1, messages, hasMore: messages.length >= HISTORY_PAGE_SIZE }));
          }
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
              const key = conversationKey(msgType, targetName);
              const isActiveConversation =
                currentTargetRef.current?.name === targetName &&
                currentTargetRef.current?.type === msgType;

              // Toast chỉ khi không phải hội thoại đang mở (đã thấy tin trong khung chat).
              if (!isQuietHours() && !isActiveConversation) {
                toast.info(`Tin nhắn mới từ ${raw.name}`);
              }

              const shouldPlay =
                !isQuietHours() &&
                isNotificationSoundEnabled() &&
                !isConversationMuted(key) &&
                (document.hidden || !isActiveConversation);

              if (shouldPlay) playNotificationSound();

              if (document.hidden) {
                showDesktopNotification({
                  title: msgType === 1 ? `Nhóm ${targetName}` : raw.name,
                  body: getNotificationPreview(raw.mes),
                  tag: key,
                  onClick: () => {
                    dispatch(setCurrentTarget({ name: targetName, type: msgType }));
                  },
                });
              }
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
        refreshUserList();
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
        resetHistoryTracking();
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

    refreshUserList();

    return () => {
      ws.onInitConnection = undefined;
      ws.onConnectionLost = undefined;
      ws.onServerError = undefined;
      unsubConnState();
      unsubParseError();
      unsubUserList();
      unsubCheckOnline();
      unsubPeopleHistory();
      unsubRoomHistory();
      unsubSendChat();
      unsubReLogin();
      unsubLogout();
      unsubAuth();
    };
  }, [dispatch, enabled, enqueueOnlineCheck, navigate, refreshUserList, requestChatHistory]);

  const targetName = currentTarget?.name;
  const targetType = currentTarget?.type;

  useEffect(() => {
    if (!enabled || !targetName || targetType === undefined) return;
    requestChatHistory({ name: targetName, type: targetType }, 1);
    if (targetType === 0) {
      enqueueOnlineCheck(targetName);
    }
  }, [targetName, targetType, enabled, enqueueOnlineCheck, requestChatHistory]);

  /** Fetch next page of older messages for current conversation */
  const fetchOlderMessages = useCallback((page: number) => {
    if (!targetName || targetType === undefined) return;
    requestChatHistory({ name: targetName, type: targetType }, page);
  }, [targetName, targetType, requestChatHistory]);

  return { connectionState, fetchOlderMessages };
}
