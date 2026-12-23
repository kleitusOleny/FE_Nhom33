import { WebSocketEvent } from "@/socket/types/WebSoketMessage";
import { createDemoFixtures, slicePage } from "./fixtures";

type WsHandler = (event: Event) => void;
type MessageHandler = (event: MessageEvent) => void;
type CloseHandler = (event: CloseEvent) => void;
type ErrorHandler = (event: Event) => void;

export class DemoSocket {
  readonly CONNECTING = 0;
  readonly OPEN = 1;
  readonly CLOSING = 2;
  readonly CLOSED = 3;

  readyState = 0;
  onopen: WsHandler | null = null;
  onmessage: MessageHandler | null = null;
  onclose: CloseHandler | null = null;
  onerror: ErrorHandler | null = null;

  private fixtures: ReturnType<typeof createDemoFixtures> | null = null;
  private pendingReplies: Map<string, ReturnType<typeof setTimeout>> = new Map();
  private closed = false;

  constructor() {
    // Simulate async connection
    setTimeout(() => {
      if (!this.closed) {
        this.readyState = this.OPEN;
        this.onopen?.(new Event("open"));
      }
    }, 50);
  }

  private ensureFixtures(username: string) {
    if (!this.fixtures || this.fixtures.username !== username) {
      this.fixtures = createDemoFixtures(username);
    }
  }

  private emit(event: string, data: any, status: "success" | "error" = "success") {
    if (this.closed || this.readyState !== this.OPEN) return;
    const payload = { event, status, data };
    if (status === "error") {
      delete (payload as any).data;
      (payload as any).mes = data;
    }
    this.onmessage?.(new MessageEvent("message", { data: JSON.stringify(payload) }));
  }

  private emitError(event: string, message: string) {
    this.emit(event, message, "error");
  }

  send(rawJson: string) {
    if (this.closed || this.readyState !== this.OPEN) return;

    let parsed: { action: string; data: { event: string; data: any } };
    try {
      parsed = JSON.parse(rawJson);
    } catch {
      return;
    }

    const { event, data } = parsed.data;

    switch (event) {
      case WebSocketEvent.LOGIN:
      case WebSocketEvent.RE_LOGIN: {
        const user = data.user?.trim() || "demo";
        this.ensureFixtures(user);
        const code = `demo-code-${Date.now()}`;
        localStorage.setItem("re_login_code", code);
        localStorage.setItem("username", user);
        this.emit(event, { RE_LOGIN_CODE: code });
        break;
      }

      case WebSocketEvent.GET_USER_LIST: {
        const user = localStorage.getItem("username")?.trim() || "demo";
        this.ensureFixtures(user);
        this.emit(event, this.fixtures!.userList);
        break;
      }

      case WebSocketEvent.GET_PEOPLE_CHAT_MES: {
        const user = localStorage.getItem("username")?.trim() || "demo";
        this.ensureFixtures(user);
        const targetName = data.name;
        const messages = targetName === "minh"
          ? this.fixtures!.dmWithPeer1
          : this.fixtures!.dmWithPeer2;
        this.emit(event, slicePage(messages, data.page || 1));
        break;
      }

      case WebSocketEvent.GET_ROOM_CHAT_MES: {
        const user = localStorage.getItem("username")?.trim() || "demo";
        this.ensureFixtures(user);
        const room = this.fixtures!.roomData;
        const page = data.page || 1;
        const slicedMessages = slicePage(room.messages, page);
        this.emit(event, {
          id: 1,
          name: room.name,
          own: room.own,
          userList: room.members,
          chatData: slicedMessages,
        });
        break;
      }

      case WebSocketEvent.SEND_CHAT_TO_PEOPLE:
      case WebSocketEvent.SEND_CHAT_TO_ROOM: {
        const user = localStorage.getItem("username")?.trim() || "demo";
        this.ensureFixtures(user);
        const isRoom = data.type === "room";
        const targetName = data.to;
        const messages = isRoom
          ? this.fixtures!.roomData.messages
          : targetName === "minh"
            ? this.fixtures!.dmWithPeer1
            : this.fixtures!.dmWithPeer2;

        const newId = messages.length > 0 ? Math.max(...messages.map((m: any) => m.id)) + 1 : 1;
        const newMsg: any = {
          id: newId,
          name: user,
          to: targetName,
          type: isRoom ? 1 : 0,
          mes: data.mes,
          createAt: new Date().toISOString(),
        };
        messages.push(newMsg);

        // Echo back to sender
        this.emit(event, newMsg);

        // Schedule auto-reply from peer
        const peer = isRoom ? "minh" : targetName;
        const replyId = newId + 1;
        const replyMsg: any = {
          id: replyId,
          name: peer,
          to: isRoom ? targetName : user,
          type: isRoom ? 1 : 0,
          mes: makeChatPayload("chat", `Tự động trả lời từ ${peer}`, [], undefined, undefined),
          createAt: new Date(Date.now() + 1500).toISOString(),
        };
        const timeout = setTimeout(() => {
          messages.push(replyMsg);
          this.emit(WebSocketEvent.SEND_CHAT_TO_PEOPLE, replyMsg);
          this.pendingReplies.delete(`${event}-${newId}`);
        }, 1500);
        this.pendingReplies.set(`${event}-${newId}`, timeout);
        break;
      }

      case WebSocketEvent.CHECK_USER_ONLINE:
      case WebSocketEvent.CHECK_USER_EXIST: {
        this.emit(event, { status: true });
        break;
      }

      case WebSocketEvent.CREATE_ROOM: {
        const user = localStorage.getItem("username")?.trim() || "demo";
        this.ensureFixtures(user);
        const newRoomName = data.name;
        this.fixtures!.userList.push({ name: newRoomName, type: 1, actionTime: new Date().toISOString() });
        this.emit(event, { id: 1, name: newRoomName, own: user, userList: [{ id: 1, name: user }], chatData: [] });
        break;
      }

      case WebSocketEvent.JOIN_ROOM: {
        this.emit(event, { status: "success" });
        break;
      }

      case WebSocketEvent.LOGOUT: {
        this.emit(event, "Đăng xuất thành công");
        break;
      }

      default:
        this.emitError(event, `Unknown event: ${event}`);
    }
  }

  close() {
    if (this.closed) return;
    this.closed = true;
    this.readyState = this.CLOSED;
    this.pendingReplies.forEach(t => clearTimeout(t));
    this.pendingReplies.clear();
    this.onclose?.(new CloseEvent("close", { code: 1000, reason: "Demo closed" }));
  }
}

// Helper copied from fixtures to avoid circular import
function makeChatPayload(
  type: "chat" | "sticker" | "attachment",
  content: string,
  attachment: any[] = [],
  senderProfile?: any,
  replyTo?: any
): string {
  return JSON.stringify({
    type,
    content,
    attachment,
    ...(senderProfile && (senderProfile.avatar || senderProfile.displayName)
      ? { senderProfile }
      : {}),
    ...(replyTo ? { replyTo } : {}),
  });
}