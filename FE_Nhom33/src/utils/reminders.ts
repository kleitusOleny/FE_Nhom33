const STORAGE_KEY = "message_reminders";

export interface Reminder {
  messageId: number;
  conversationKey: string;
  username: string;
  preview: string;
  fireAt: number;
  createdAt: number;
}

let initialized = false;

function loadReminders(): Reminder[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((r): r is Reminder =>
      typeof r.messageId === "number" &&
      typeof r.conversationKey === "string" &&
      typeof r.fireAt === "number"
    );
  } catch {
    return [];
  }
}

function saveReminders(reminders: Reminder[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(reminders));
  } catch {
  }
}

function ensureScheduler(): void {
  if (initialized) return;
  initialized = true;

  setInterval(() => {
    const now = Date.now();
    const reminders = loadReminders();
    const due = reminders.filter((r) => r.fireAt <= now);
    if (due.length === 0) return;

    const remaining = reminders.filter((r) => r.fireAt > now);
    saveReminders(remaining);

    due.forEach((r) => {
      fireReminder(r);
    });
  }, 30000);
}

function fireReminder(r: Reminder): void {
  const body = `${r.username}: ${r.preview.slice(0, 100)}`;
  if ("Notification" in window && Notification.permission === "granted") {
    new Notification("Nhắc tin nhắn", { body, tag: `remind-${r.messageId}` });
  }
  import("@/utils/toast").then(({ toast }) => {
    toast.info(`🔔 Nhắc: ${body}`);
  });
}

export function scheduleReminder(
  messageId: number,
  conversationKey: string,
  username: string,
  preview: string,
  minutes: number
): void {
  const fireAt = Date.now() + minutes * 60 * 1000;
  const reminder: Reminder = {
    messageId,
    conversationKey,
    username,
    preview,
    fireAt,
    createdAt: Date.now(),
  };
  const reminders = loadReminders();
  reminders.push(reminder);
  saveReminders(reminders);
  ensureScheduler();
}

export function cancelReminder(messageId: number): void {
  const reminders = loadReminders().filter((r) => r.messageId !== messageId);
  saveReminders(reminders);
}

export function hasReminder(messageId: number): boolean {
  return loadReminders().some((r) => r.messageId === messageId);
}

export function getReminderTime(messageId: number): number | null {
  const r = loadReminders().find((r) => r.messageId === messageId);
  return r?.fireAt ?? null;
}

if (typeof window !== "undefined") {
  if ("Notification" in window && Notification.permission === "default") {
    Notification.requestPermission().catch(() => {});
  }
  ensureScheduler();
}

// ponytail: hardcode until i18n keys land
export const REMINDER_LABELS = {
  remind: "Nhắc lại tin nhắn",
  remind15: "Nhắc sau 15 phút",
  remind60: "Nhắc sau 1 giờ",
  reminded: "Đã nhắc",
  cancel: "Hủy nhắc",
  scheduled: "Đã đặt nhắc tin nhắn",
} as const;