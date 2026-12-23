const BUBBLE_KEY = "chat_bubble_color";
const WALLPAPER_KEY = "chat_wallpaper";
const DATA_SAVER_KEY = "chat_data_saver";

export interface BubbleColor {
  id: string;
  name: string;
  value: string;
}

export interface ChatWallpaper {
  id: string;
  name: string;
  /** Giá trị CSS background (màu hoặc gradient) */
  value: string;
  /** Màu nền gợi ý cho chế độ tối */
  darkValue?: string;
}

export const BUBBLE_COLORS: BubbleColor[] = [
  { id: "indigo", name: "Tím xanh", value: "#4f46e5" },
  { id: "blue", name: "Xanh dương", value: "#2563eb" },
  { id: "emerald", name: "Xanh lá", value: "#059669" },
  { id: "rose", name: "Hồng", value: "#e11d48" },
  { id: "amber", name: "Cam", value: "#d97706" },
  { id: "slate", name: "Xám đậm", value: "#334155" },
];

export const CHAT_WALLPAPERS: ChatWallpaper[] = [
  {
    id: "none",
    name: "Mặc định",
    // Nền xám nhạt: bong bóng của người khác (trắng) vẫn tách khỏi nền.
    value: "#eef1f5",
    darkValue: "#111827",
  },
  {
    id: "indigo",
    name: "Khói tím",
    value: "linear-gradient(180deg, #eef2ff 0%, #f8fafc 100%)",
    darkValue: "linear-gradient(180deg, #1e1b4b 0%, #111827 100%)",
  },
  {
    id: "sky",
    name: "Mây xanh",
    value: "linear-gradient(180deg, #e0f2fe 0%, #f8fafc 100%)",
    darkValue: "linear-gradient(180deg, #0c4a6e 0%, #111827 100%)",
  },
  {
    id: "mint",
    name: "Bạc hà",
    value: "linear-gradient(180deg, #dcfce7 0%, #f8fafc 100%)",
    darkValue: "linear-gradient(180deg, #064e3b 0%, #111827 100%)",
  },
  {
    id: "dots",
    name: "Chấm bi",
    value: "radial-gradient(#cbd5e1 1px, transparent 1px) 0 0 / 18px 18px, #f8fafc",
    darkValue: "radial-gradient(#334155 1px, transparent 1px) 0 0 / 18px 18px, #0f172a",
  },
];

export const getBubbleColor = (): BubbleColor =>
  BUBBLE_COLORS.find((color) => color.id === localStorage.getItem(BUBBLE_KEY)) ??
  BUBBLE_COLORS[0];

export const getWallpaper = (): ChatWallpaper =>
  CHAT_WALLPAPERS.find((wallpaper) => wallpaper.id === localStorage.getItem(WALLPAPER_KEY)) ??
  CHAT_WALLPAPERS[0];

const isDarkMode = () => document.documentElement.classList.contains("dark");

/** Áp dụng màu bong bóng + hình nền vào CSS variables toàn cục. */
export const applyChatAppearance = () => {
  const bubble = getBubbleColor();
  const wallpaper = getWallpaper();
  const root = document.documentElement;

  root.style.setProperty("--bubble-owner", bubble.value);
  root.style.setProperty(
    "--chat-wallpaper",
    isDarkMode() && wallpaper.darkValue ? wallpaper.darkValue : wallpaper.value
  );
};

const persistAndApply = () => {
  applyChatAppearance();
  window.dispatchEvent(new Event("chat:appearance-changed"));
};

export const setBubbleColor = (id: string) => {
  localStorage.setItem(BUBBLE_KEY, id);
  persistAndApply();
};

export const setWallpaper = (id: string) => {
  localStorage.setItem(WALLPAPER_KEY, id);
  persistAndApply();
};

export const subscribeAppearance = (listener: () => void) => {
  window.addEventListener("chat:appearance-changed", listener);
  return () => window.removeEventListener("chat:appearance-changed", listener);
};

/** Data saver: skip auto-loading attachments and link previews. */
export const isDataSaver = () => localStorage.getItem(DATA_SAVER_KEY) === "true";

export const setDataSaver = (enabled: boolean) => {
  localStorage.setItem(DATA_SAVER_KEY, String(enabled));
};
