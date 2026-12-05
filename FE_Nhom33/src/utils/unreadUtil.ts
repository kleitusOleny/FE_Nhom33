import type { ChatMessage } from "@/store/slice/chatSlice";

export const countUnreadMessages = (
  messages: ChatMessage[] | undefined,
  lastReadAt: string | undefined,
  currentUsername: string
): number => {
  if (!messages || messages.length === 0) return 0;

  const lastReadTime = lastReadAt ? new Date(lastReadAt).getTime() : 0;

  return messages.reduce((total, message) => {
    if (message.name === currentUsername) return total;
    const created = new Date(message.createAt).getTime();
    if (Number.isNaN(created)) return total;
    return created > lastReadTime ? total + 1 : total;
  }, 0);
};
