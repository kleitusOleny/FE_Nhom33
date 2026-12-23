import type { ChatMessage, RoomData } from "@/store/slice/chatSlice";
import { conversationKey } from "@/store/slice/unreadSlice";

export interface SearchResult {
  conversationKey: string;
  conversationName: string;
  conversationType: 0 | 1;
  messageId: number;
  snippet: string;
  senderName: string;
  createAt: string;
  contentType: "text" | "image" | "file" | "link" | "sticker";
}

export interface SearchFilters {
  sender?: string;
  dateFrom?: string;
  dateTo?: string;
  contentType?: "text" | "image" | "file" | "link" | "sticker";
}

function getContentType(message: ChatMessage): "text" | "image" | "file" | "link" | "sticker" {
  try {
    const parsed = JSON.parse(message.mes) as {
      type?: string;
      content?: string;
      attachment?: unknown[];
    } | null;

    if (parsed && typeof parsed === "object") {
      if (parsed.type === "sticker") return "sticker";

      if (Array.isArray(parsed.attachment) && parsed.attachment.length > 0) {
        const firstAtt = parsed.attachment[0];
        if (typeof firstAtt === "object" && firstAtt !== null && "kind" in firstAtt) {
          const kind = (firstAtt as { kind?: string }).kind;
          if (kind === "image" || kind === "video") return "image";
          return "file";
        }
        return "file";
      }

      if (typeof parsed.content === "string" && parsed.content.trim()) {
        const urls = parsed.content.match(/https?:\/\/[^\s]+/g);
        if (urls && urls.length > 0) return "link";
        return "text";
      }

      return "text";
    }
  } catch {
    // plain text
  }
  return "text";
}

function getSnippet(message: ChatMessage, maxLength = 120): string {
  try {
    const parsed = JSON.parse(message.mes) as {
      type?: string;
      content?: string;
      attachment?: unknown[];
    } | null;

    if (parsed && typeof parsed === "object") {
      if (parsed.type === "sticker") return "[Nhãn dán]";

      if (Array.isArray(parsed.attachment) && parsed.attachment.length > 0) {
        const names = parsed.attachment
          .filter((a): a is { name?: string } => typeof a === "object" && a !== null && "name" in a)
          .map((a) => a.name)
          .filter(Boolean);
        if (names.length > 0) return `[Tệp: ${names.join(", ")}]`;
        return "[Tệp đính kèm]";
      }

      if (typeof parsed.content === "string" && parsed.content.trim()) {
        return parsed.content
          .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
          .replace(/(\*\*|\*|\+\+)/g, "")
          .replace(/^#{1,6}\s+|^>\s+/gm, "")
          .replace(/\s+/g, " ")
          .trim()
          .slice(0, maxLength);
      }
      return "[Tin nhắn]";
    }
  } catch {
    return message.mes
      .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
      .replace(/(\*\*|\*|\+\+)/g, "")
      .replace(/^#{1,6}\s+|^>\s+/gm, "")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, maxLength);
  }
  return "[Tin nhắn]";
}

function matchesFilters(
  message: ChatMessage,
  filters: SearchFilters,
  _participants: string[]
): boolean {
  if (filters.sender && message.name !== filters.sender) return false;

  if (filters.dateFrom) {
    const msgTime = new Date(message.createAt).getTime();
    const fromTime = new Date(filters.dateFrom).getTime();
    if (msgTime < fromTime) return false;
  }

  if (filters.dateTo) {
    const msgTime = new Date(message.createAt).getTime();
    const toTime = new Date(filters.dateTo).getTime();
    if (msgTime > toTime) return false;
  }

  if (filters.contentType) {
    const ct = getContentType(message);
    if (ct !== filters.contentType) return false;
  }

  return true;
}

/**
 * Tìm kiếm toàn bộ hội thoại đã tải trong Redux state.
 * Chỉ tìm trên lịch sử đã load (peopleHistory + roomHistory).
 */
export function searchAllConversations(
  peopleHistory: Record<string, ChatMessage[]>,
  roomHistory: Record<string, RoomData>,
  keyword: string,
  filters: SearchFilters = {},
  currentUsername: string
): SearchResult[] {
  const kw = keyword.trim().toLowerCase();
  if (!kw) return [];

  const results: SearchResult[] = [];

  // Search DMs
  for (const [convName, messages] of Object.entries(peopleHistory)) {
    const key = conversationKey(0, convName);
    const participants = [convName, currentUsername].filter(Boolean);

    for (const msg of messages) {
      const snippet = getSnippet(msg);
      if (!snippet.toLowerCase().includes(kw)) continue;

      if (!matchesFilters(msg, filters, participants)) continue;

      results.push({
        conversationKey: key,
        conversationName: convName,
        conversationType: 0,
        messageId: msg.id,
        snippet,
        senderName: msg.name,
        createAt: msg.createAt,
        contentType: getContentType(msg),
      });
    }
  }

  // Search Groups
  for (const [roomName, roomData] of Object.entries(roomHistory)) {
    const key = conversationKey(1, roomName);
    const participants = roomData.members.map((m) => m.name);

    for (const msg of roomData.messages) {
      const snippet = getSnippet(msg);
      if (!snippet.toLowerCase().includes(kw)) continue;

      if (!matchesFilters(msg, filters, participants)) continue;

      results.push({
        conversationKey: key,
        conversationName: roomName,
        conversationType: 1,
        messageId: msg.id,
        snippet,
        senderName: msg.name,
        createAt: msg.createAt,
        contentType: getContentType(msg),
      });
    }
  }

  // Sort by time descending (newest first)
  results.sort((a, b) => new Date(b.createAt).getTime() - new Date(a.createAt).getTime());

  return results;
}

/**
 * Nhóm kết quả theo hội thoại, giới hạn số match/hội thoại.
 * Trả về cấu trúc: [{ conversationKey, conversationName, conversationType, matches: [...], hasMore: boolean }]
 */
export function groupSearchResults(
  results: SearchResult[],
  maxPerConversation = 3
): Array<{
  conversationKey: string;
  conversationName: string;
  conversationType: 0 | 1;
  matches: SearchResult[];
  hasMore: boolean;
}> {
  const groups = new Map<
    string,
    { conversationKey: string; conversationName: string; conversationType: 0 | 1; matches: SearchResult[] }
  >();

  for (const r of results) {
    const existing = groups.get(r.conversationKey);
    if (existing) {
      existing.matches.push(r);
    } else {
      groups.set(r.conversationKey, {
        conversationKey: r.conversationKey,
        conversationName: r.conversationName,
        conversationType: r.conversationType,
        matches: [r],
      });
    }
  }

  return Array.from(groups.values()).map((g) => ({
    ...g,
    matches: g.matches.slice(0, maxPerConversation),
    hasMore: g.matches.length > maxPerConversation,
  }));
}