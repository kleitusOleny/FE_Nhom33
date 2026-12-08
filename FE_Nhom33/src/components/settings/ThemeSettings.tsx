import { useState } from "react";
import { Moon, Sun } from "lucide-react";
import { useLanguage } from "@/i18n/LanguageContext";

type ThemeMode = "light" | "dark";

export default function ThemeSettings() {
  const { t } = useLanguage();
  const [theme, setTheme] = useState<"light" | "dark">(() =>
    localStorage.getItem("theme") === "dark" ? "dark" : "light"
  );

  const handleSelectTheme = (nextTheme: ThemeMode) => {
    setTheme(nextTheme);
    localStorage.setItem("theme", nextTheme);
    document.documentElement.classList.toggle("dark", nextTheme === "dark");
  };

  return (
    <div className="space-y-2.5">
      <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">{t("displayMode")}</h3>
      <div className="grid grid-cols-2 gap-3">
        <button type="button"
          onClick={() => handleSelectTheme("light")}
          className={`flex items-center gap-3 rounded-xl border p-3.5 text-left transition-all cursor-pointer ${
            theme === "light"
              ? "border-indigo-500 bg-indigo-50/70 text-indigo-700 ring-1 ring-indigo-500 dark:bg-indigo-950/40 dark:text-indigo-300"
              : "border-gray-200 hover:bg-gray-50 dark:border-gray-700 dark:hover:bg-gray-800"
          }`}>
          <Sun size={18} />
          <div>
            <p className="text-sm font-medium">{t("light")}</p>
            <p className="text-xs text-gray-500 dark:text-gray-400">{t("lightDesc")}</p>
          </div>
        </button>

        <button type="button"
          onClick={() => handleSelectTheme("dark")}
          className={`flex items-center gap-3 rounded-xl border p-3.5 text-left transition-all cursor-pointer ${theme === "dark"
              ? "border-indigo-500 bg-indigo-50/70 text-indigo-700 ring-1 ring-indigo-500 dark:bg-indigo-950/40 dark:text-indigo-300"
              : "border-gray-200 hover:bg-gray-50 dark:border-gray-700 dark:hover:bg-gray-800"
          }`}>
          <Moon size={18} />
          <div>
            <p className="text-sm font-medium">{t("dark")}</p>
            <p className="text-xs text-gray-500 dark:text-gray-400">{t("darkDesc")}</p>
          </div>
        </button>
      </div>
    </div>
  );
}
