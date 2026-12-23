import { useEffect, useState } from "react";
import { Moon, Monitor, Sun } from "lucide-react";
import { useLanguage } from "@/i18n/LanguageContext";
import { getThemeMode, setThemeMode, subscribeSystemTheme, type ThemeMode } from "@/utils/themeMode";
import { applyChatAppearance } from "@/utils/chatAppearance";

export default function ThemeSettings() {
  const { t } = useLanguage();
  const [theme, setTheme] = useState<ThemeMode>(() => getThemeMode());

  useEffect(() => {
    if (theme !== "system") return;
    const cleanup = subscribeSystemTheme(() => {
      setTheme(getThemeMode());
    });
    return cleanup;
  }, [theme]);

  const handleSelectTheme = (nextTheme: ThemeMode) => {
    setTheme(nextTheme);
    setThemeMode(nextTheme);
    applyChatAppearance();
  };

  const options = [
    { value: "light" as ThemeMode, icon: Sun, label: t("light"), desc: t("lightDesc") },
    { value: "dark" as ThemeMode, icon: Moon, label: t("dark"), desc: t("darkDesc") },
    { value: "system" as ThemeMode, icon: Monitor, label: "Theo hệ thống", desc: "Tự đổi theo cài đặt hệ điều hành" },
  ];

  return (
    <div className="space-y-2.5">
      <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">{t("displayMode")}</h3>
      <div className="grid grid-cols-3 gap-3">
        {options.map((option) => {
          const Icon = option.icon;
          const isActive = theme === option.value;
          return (
            <button
              key={option.value}
              type="button"
              onClick={() => handleSelectTheme(option.value)}
              className={`rounded-xl border p-3 text-left transition-all cursor-pointer flex flex-col items-center gap-2 ${
                isActive
                  ? "border-indigo-500 bg-indigo-50/70 text-indigo-700 ring-1 ring-indigo-500 dark:bg-indigo-950/40 dark:text-indigo-300"
                  : "border-gray-200 hover:bg-gray-50 dark:border-gray-700 dark:hover:bg-gray-800"
              }`}
            >
              <Icon size={20} />
              <div>
                <p className="text-xs font-medium">{option.label}</p>
                <p className="mt-0.5 text-[10px] leading-tight text-gray-500 dark:text-gray-400">
                  {option.desc}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}