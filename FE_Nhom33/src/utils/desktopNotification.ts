const KEY = "chat_desktop_notify";
const QUIET_FROM_KEY = "chat_quiet_from";
const QUIET_TO_KEY = "chat_quiet_to";
const HIDE_CONTENT_KEY = "chat_hide_notify_content";

const isSupported = () => typeof window !== "undefined" && "Notification" in window;

export const getDesktopNotifyPermission = (): NotificationPermission | "unsupported" =>
  isSupported() ? Notification.permission : "unsupported";

export const isDesktopNotifyEnabled = () =>
  isSupported() && Notification.permission === "granted" && localStorage.getItem(KEY) === "true";

export const getDesktopNotifyPreference = () => localStorage.getItem(KEY) === "true";

export const getQuietHours = () => ({
  from: localStorage.getItem(QUIET_FROM_KEY) ?? "",
  to: localStorage.getItem(QUIET_TO_KEY) ?? "",
});

export const setQuietHours = (from: string, to: string) => {
  if (from && to) {
    localStorage.setItem(QUIET_FROM_KEY, from);
    localStorage.setItem(QUIET_TO_KEY, to);
  } else {
    localStorage.removeItem(QUIET_FROM_KEY);
    localStorage.removeItem(QUIET_TO_KEY);
  }
};

export const shouldShowContent = () => localStorage.getItem(HIDE_CONTENT_KEY) !== "true";

export const setHideNotificationContent = (hide: boolean) => {
  localStorage.setItem(HIDE_CONTENT_KEY, String(hide));
};

/** True when current local time is inside the configured quiet-hours window. */
export const isQuietHours = (now = new Date()) => {
  const { from, to } = getQuietHours();
  if (!from || !to) return false;
  const [fromH, fromM] = from.split(":").map(Number);
  const [toH, toM] = to.split(":").map(Number);
  if ([fromH, fromM, toH, toM].some(Number.isNaN)) return false;

  const minutes = now.getHours() * 60 + now.getMinutes();
  const start = fromH * 60 + fromM;
  const end = toH * 60 + toM;
  return start === end ? true : start < end
    ? minutes >= start && minutes < end
    : minutes >= start || minutes < end;
};

/** Master switch for toast/sound/desktop notification dispatch. */
export const shouldNotify = () => !isQuietHours();

/** Bật/tắt thông báo desktop; trả về true nếu đã được cấp quyền. */
export const setDesktopNotifyEnabled = async (enabled: boolean): Promise<boolean> => {
  if (!isSupported()) return false;

  if (!enabled) {
    localStorage.setItem(KEY, "false");
    return false;
  }

  const permission =
    Notification.permission === "granted"
      ? "granted"
      : await Notification.requestPermission();

  const granted = permission === "granted";
  localStorage.setItem(KEY, String(granted));
  return granted;
};

export interface DesktopNotifyOptions {
  title: string;
  body: string;
  tag?: string;
  onClick?: () => void;
}

export const showDesktopNotification = ({ title, body, tag, onClick }: DesktopNotifyOptions) => {
  if (!isDesktopNotifyEnabled() || isQuietHours()) return;

  const showContent = shouldShowContent();
  try {
    const notification = new Notification(showContent ? title : "LongChat", {
      body: showContent ? body : "Bạn có tin nhắn mới",
      tag,
      icon: "/favicon.svg",
      silent: true,
    });

    notification.onclick = () => {
      window.focus();
      onClick?.();
      notification.close();
    };

    window.setTimeout(() => notification.close(), 6000);
  } catch {
    // Trình duyệt không cho phép hiển thị
  }
};
