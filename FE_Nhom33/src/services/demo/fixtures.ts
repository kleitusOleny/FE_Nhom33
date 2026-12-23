import type { ChatMessage, RoomData, ChatTarget } from "@/store/slice/chatSlice";

const PAGE_SIZE = 20;
const STICKER_URL = "https://media.giphy.com/media/l0MYt5jPR6QX5pnqM/giphy.gif";
const IMAGE_URL = "https://picsum.photos/seed/demo-chat/800/600";

function iso(daysAgo: number, hour: number, minute: number): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
}

function todayIso(index: number, total: number): string {
  const now = new Date();
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  const span = Math.max(now.getTime() - start.getTime(), total * 60_000);
  const t = start.getTime() + (span * (index + 1)) / (total + 1);
  return new Date(t).toISOString();
}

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

function createMessages(
  myName: string,
  peerName: string,
  isRoom: boolean
): ChatMessage[] {
  const messages: ChatMessage[] = [];
  let id = 1;

  // Last week (20 messages, plain text)
  for (let i = 0; i < 20; i++) {
    const from = i % 3 === 0 ? myName : peerName;
    const to = isRoom ? "Demo Room" : peerName === myName ? "alice" : myName;
    messages.push({
      id: id++,
      name: from,
      to,
      type: isRoom ? 1 : 0,
      mes: `Tuần trước tin nhắn ${i + 1} từ ${from}`,
      createAt: iso(7, 9 + (i % 12), (i * 5) % 60),
    });
  }

  // Yesterday (10 messages, mix)
  const yesterdaySpecial: Array<() => { mes: string; from: string }> = [
    () => ({
      mes: makeChatPayload("chat", "**Đây là tin nhắn **in đậm** với markdown**", [], undefined, undefined),
      from: myName,
    }),
    () => ({
      mes: makeChatPayload("chat", "- Mục 1\n- Mục 2\n- Mục 3\n\nDanh sách markdown", [], undefined, undefined),
      from: peerName,
    }),
    () => ({
      mes: makeChatPayload(
        "chat",
        "```javascript\nfunction hello() {\n  console.log('Xin chào demo');\n}\n```",
        [],
        undefined,
        undefined
      ),
      from: myName,
    }),
    () => ({
      mes: makeChatPayload("chat", "Dòng 1\nDòng 2\nDòng 3\nDòng 4\nDòng 5\nDòng 6\nDòng 7\nDòng 8\nDòng 9\nDòng 10\nDòng 11\nDòng 12\nDòng 13\nDòng 14\nDòng 15\nDòng 16", [], undefined, undefined),
      from: peerName,
    }),
    () => ({
      mes: makeChatPayload("sticker", STICKER_URL, [], undefined, undefined),
      from: myName,
    }),
    () => ({
      mes: makeChatPayload("attachment", "Ảnh demo", [{ url: IMAGE_URL, kind: "image" }], undefined, undefined),
      from: peerName,
    }),
    () => ({
      mes: makeChatPayload("chat", "Trả lời tin nhắn trước", [], undefined, { id: id - 6, name: peerName, preview: "Dòng 1..." }),
      from: myName,
    }),
    () => ({ mes: "Tin nhắn thuần văn bản không JSON", from: peerName }),
    () => ({ mes: makeChatPayload("chat", "Hôm qua cuối cùng", [], undefined, undefined), from: myName }),
    () => ({ mes: makeChatPayload("chat", "Hôm qua cuối cùng 2", [], undefined, undefined), from: peerName }),
  ];

  for (let i = 0; i < 10; i++) {
    const { mes, from } = yesterdaySpecial[i]();
    const to = isRoom ? "Demo Room" : from === myName ? peerName : myName;
    messages.push({
      id: id++,
      name: from,
      to,
      type: isRoom ? 1 : 0,
      mes,
      createAt: iso(1, 9 + (i % 12), (i * 5) % 60),
    });
  }

  // Today (10 messages, spread across day)
  for (let i = 0; i < 10; i++) {
    const from = i % 2 === 0 ? myName : peerName;
    const to = isRoom ? "Demo Room" : from === myName ? peerName : myName;
    messages.push({
      id: id++,
      name: from,
      to,
      type: isRoom ? 1 : 0,
      mes: makeChatPayload("chat", `Hôm nay tin nhắn ${i + 1} từ ${from}`, [], undefined, undefined),
      createAt: todayIso(i, 10),
    });
  }

  return messages;
}

export function createDemoFixtures(username: string) {
  const peer1 = "minh";
  const peer2 = "lan";
  const roomName = "Demo Room";

  const userList: ChatTarget[] = [
    { name: peer1, type: 0, actionTime: new Date().toISOString() },
    { name: peer2, type: 0, actionTime: new Date(Date.now() - 3600_000).toISOString() },
    { name: roomName, type: 1, actionTime: new Date(Date.now() - 7200_000).toISOString() },
  ];

  const dmWithPeer1 = createMessages(username, peer1, false);
  const dmWithPeer2 = createMessages(username, peer2, false);
  const roomMessages = createMessages(username, peer1, true); // room uses same generator

  const roomData: RoomData = {
    name: roomName,
    own: username,
    members: [
      { id: 1, name: username },
      { id: 2, name: peer1 },
      { id: 3, name: peer2 },
    ],
    messages: roomMessages,
  };

  return {
    username,
    userList,
    dmWithPeer1,
    dmWithPeer2,
    roomData,
    PAGE_SIZE,
  };
}

export function slicePage<T>(items: T[], page: number): T[] {
  const end = items.length - (page - 1) * PAGE_SIZE;
  const start = Math.max(0, end - PAGE_SIZE);
  return items.slice(start, end);
}