const KEY = "chat_drafts_v1";
export const DRAFTS_EVENT = "chat:drafts-changed";

type DraftMap = Record<string, string>;

const load = (): DraftMap => {
  try {
    const parsed = JSON.parse(localStorage.getItem(KEY) ?? "{}");
    return parsed && typeof parsed === "object" ? (parsed as DraftMap) : {};
  } catch {
    return {};
  }
};

const save = (value: DraftMap) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(value));
  } catch {
    // bỏ qua lỗi dung lượng
  }
  window.dispatchEvent(new Event(DRAFTS_EVENT));
};

const stripHtml = (html: string) =>
  html
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/<\/(p|div|li|blockquote|h[1-6])>/gi, " ")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();

/** Nội dung nháp (HTML) của một hội thoại. */
export const getDraft = (conversationKey: string): string => {
  if (!conversationKey) return "";
  return load()[conversationKey] ?? "";
};

/** Đoạn xem trước ngắn gọn để hiện ở danh sách hội thoại. */
export const getDraftPreview = (conversationKey: string, maxLength = 60): string => {
  const preview = stripHtml(getDraft(conversationKey));
  if (!preview) return "";
  return preview.length > maxLength ? `${preview.slice(0, maxLength)}…` : preview;
};

/** Xem trước từ HTML nháp (dùng khi tính từ snapshot). */
export const previewFromDraftHtml = (html: string, maxLength = 60): string => {
  const preview = stripHtml(html);
  if (!preview) return "";
  return preview.length > maxLength ? `${preview.slice(0, maxLength)}…` : preview;
};

/** Snapshot thô của localStorage, dùng cho useSyncExternalStore. */
export const getDraftsSnapshot = () => {
  try {
    return localStorage.getItem(KEY) ?? "{}";
  } catch {
    return "{}";
  }
};

export const parseDraftsSnapshot = (snapshot: string): Record<string, string> => {
  try {
    const parsed = JSON.parse(snapshot || "{}");
    return parsed && typeof parsed === "object" ? (parsed as Record<string, string>) : {};
  } catch {
    return {};
  }
};

export const saveDraft = (conversationKey: string, html: string) => {
  if (!conversationKey) return;
  const text = stripHtml(html);
  const all = load();

  if (!text) {
    if (!(conversationKey in all)) return;
    delete all[conversationKey];
    save(all);
    return;
  }

  if (all[conversationKey] === html) return;
  all[conversationKey] = html;
  save(all);
};

export const clearDraft = (conversationKey: string) => {
  const all = load();
  if (!(conversationKey in all)) return;
  delete all[conversationKey];
  save(all);
};

export const subscribeDrafts = (listener: () => void) => {
  window.addEventListener(DRAFTS_EVENT, listener);
  return () => window.removeEventListener(DRAFTS_EVENT, listener);
};
