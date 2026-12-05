import { useState } from "react";
import { Moon, Sun } from "lucide-react";

type ThemeMode = "light" | "dark";

export default function ThemeSettings() {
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
      <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">Chế độ hiển thị</h3>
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
            <p className="text-sm font-medium">Sáng</p>
            <p className="text-xs text-gray-500 dark:text-gray-400">Giao diện mặc định</p>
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
            <p className="text-sm font-medium">Tối</p>
            <p className="text-xs text-gray-500 dark:text-gray-400">Dịu mắt ban đêm</p>
          </div>
        </button>
      </div>
    </div>
  );
}
