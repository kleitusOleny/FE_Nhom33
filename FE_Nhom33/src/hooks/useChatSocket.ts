import { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { WebsocketInstance } from "@/socket/WebsocketInstance";
import { WebSocketEvent } from "@/socket/types/WebSoketMessage";
import { chatSocketService } from "@/services/chatSocketService";
import {
  addIncomingMessage, setChatError, setCurrentTarget, setPeopleHistory, setRoomHistory, setUserList,
  setUserExist, setUserOnline, type ChatMessage, type ChatTarget,
} from "@/store/slice/chatSlice";

import type { AppDispatch, RootState } from "@/store/store";

export function useChatSocket(enabled: boolean) {
  const navigate = useNavigate();
  const dispatch = useDispatch<AppDispatch>();
  const currentTarget = useSelector(
    (state: RootState) => state.chat.currentTarget
  );

  const currentTargetRef = useRef<ChatTarget | null>(currentTarget);
  const joinedRoomsRef = useRef<Set<string>>(new Set());
  useEffect(() => {
    currentTargetRef.current = currentTarget;
  }, [currentTarget]);

  useEffect(() => {
    if (!enabled) return;

    const ws = WebsocketInstance.getInstance();
    const myUsername = (localStorage.getItem("username") || "").trim();

    const unsubUserList = ws.subscribe(WebSocketEvent.GET_USER_LIST, (res) => {
      if (res.status === "success") {
        const mapped: ChatTarget[] = res.data.map((item) => ({
          name: item.name,
          type: item.type === 1 ? 1 : 0,
          actionTime: item.actionTime,
        }));
        dispatch(setUserList(mapped));
      }
    });

    const unsubJoinRoom = ws.subscribe(WebSocketEvent.JOIN_ROOM, (res) => {
      if (res.status === "success") {
        const name = (res.data as unknown as { name?: string })?.name;
        if (name) joinedRoomsRef.current.add(name);
        const target = currentTargetRef.current;
        if (target?.type === 1 && (!name || target.name === name)) {
          chatSocketService.fetchChatHistory(target, 1);
        }
      } else {
        dispatch(setChatError(res.mes));
      }
    });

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
          dispatch(
            setRoomHistory({
              name: raw.name,
              own: raw.own,
              members: raw.userList ?? raw.user ?? [],
              messages: raw.chatData ?? raw.chatMess ?? [],
            })
          );
        } else {
          dispatch(setChatError(res.mes));
        }
      }
    );

    const unsubOnline = ws.subscribe(WebSocketEvent.CHECK_USER_ONLINE, (res) => {
      const user = currentTargetRef.current?.name;
      if (!user) return;
      if (res.status === "success") {
        dispatch(setUserOnline({ user, status: res.data.status }));
      }
    });

    const unsubExist = ws.subscribe(WebSocketEvent.CHECK_USER_EXIST, (res) => {
      const user = currentTargetRef.current?.name;
      if (!user) return;
      if (res.status === "success") {
        dispatch(setUserExist({ user, exists: res.data.status }));
      }
    });

    const unsubSendChat = ws.subscribe(
      WebSocketEvent.SEND_CHAT_TO_PEOPLE,
      (res) => {
        if (res.status === "success") {
          const raw = res.data as unknown as ChatMessage & {
            to?: string;
            type?: number;
          };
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
          }
        }
      }
    );

    const unsubReLogin = ws.subscribe(WebSocketEvent.RE_LOGIN, (res) => {
      if (res.status === "success") {
        localStorage.setItem("re_login_code", res.data.RE_LOGIN_CODE);
        joinedRoomsRef.current.clear();
        chatSocketService.fetchUserList();
      } else {
        localStorage.removeItem("username");
        localStorage.removeItem("re_login_code");
        dispatch(setCurrentTarget(null));
        navigate("/login");
      }
    });

    const unsubAuth = ws.subscribe("AUTH" as WebSocketEvent, () => {
      const user = localStorage.getItem("username");
      const code = localStorage.getItem("re_login_code");
      if (user && code) {
        chatSocketService.reLogin(user, code);
      } else {
        navigate("/login");
      }
    });

    chatSocketService.fetchUserList();

    return () => {
      unsubUserList();
      unsubJoinRoom();
      unsubPeopleHistory();
      unsubRoomHistory();
      unsubOnline();
      unsubExist();
      unsubSendChat();
      unsubReLogin();
      unsubAuth();
    };
  }, [dispatch, enabled, navigate]);

  useEffect(() => {
    if (!enabled || !currentTarget) return;
    if (currentTarget.type === 1 && !joinedRoomsRef.current.has(currentTarget.name)) {
      chatSocketService.joinRoom(currentTarget.name);
      return;
    }
    chatSocketService.fetchChatHistory(currentTarget, 1);
    if (currentTarget.type === 0) {
      chatSocketService.checkUserOnline(currentTarget.name);
      chatSocketService.checkUserExist(currentTarget.name);
    }
  }, [currentTarget, enabled]);
}
