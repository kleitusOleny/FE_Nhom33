import { applyChatAppearance } from "@/utils/chatAppearance";

export type ThemeMode = "light" | "dark" | "system";

const THEME_KEY = "theme";
const DARK_MODE_QUERY = "(prefers-color-scheme: dark)";

/** Đọc chế độ đã lưu; người dùng mới dùng chế độ theo hệ thống. */
export const getThemeMode = (): ThemeMode => {
  const stored = localStorage.getItem(THEME_KEY);
  if (stored === "light" || stored === "dark" || stored === "system") {
    return stored;
  }
  return "system";
};

/** Áp dụng class dark dùng chung toàn app. */
export const applyThemeMode = (mode: ThemeMode) => {
  const isDark =
    mode === "dark" ||
    (mode === "system" && window.matchMedia(DARK_MODE_QUERY).matches);
  document.documentElement.classList.toggle("dark", isDark);
};

/** Lưu chế độ, đồng bộ class dark và cập nhật biến giao diện chat. */
export const setThemeMode = (mode: ThemeMode) => {
  localStorage.setItem(THEME_KEY, mode);
  applyThemeMode(mode);
  applyChatAppearance();
};

/** Nghe thay đổi nền hệ thống; trả về cleanup. */
export const subscribeSystemTheme = (onChange: () => void) => {
  const mediaQuery = window.matchMedia(DARK_MODE_QUERY);
  mediaQuery.addEventListener("change", onChange);
  return () => mediaQuery.removeEventListener("change", onChange);
};

/** Khởi tạo chủ đề và hỗ trợ đổi theo hệ thống; trả về cleanup. */
export const initTheme = () => {
  const mode = getThemeMode();
  localStorage.setItem(THEME_KEY, mode);
  applyThemeMode(mode);
  applyChatAppearance();

  return subscribeSystemTheme(() => {
    if (getThemeMode() !== "system") return;
    applyThemeMode("system");
    applyChatAppearance();
  });
};
