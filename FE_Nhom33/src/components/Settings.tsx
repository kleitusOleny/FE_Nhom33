import { useState } from "react";
import { Globe, Moon, Sun, Bell } from "lucide-react";
import { toast } from "@/components/common/Toaster";

type Theme = "light" | "dark";

export default function Settings() {
  const [theme, setTheme] = useState<Theme>(
    () => (localStorage.getItem("theme") as Theme) || "light"
  );
  const [language, setLanguage] = useState(
    () => localStorage.getItem("language") || "vi"
  );
  const [toastEnabled, setToastEnabled] = useState(
    () => localStorage.getItem("toast_enabled") !== "false"
  );

  const changeTheme = (next: Theme) => {
    setTheme(next);
    localStorage.setItem("theme", next);
    document.documentElement.classList.toggle("dark", next === "dark");
  };

  const changeLanguage = (next: string) => {
    setLanguage(next);
    localStorage.setItem("language", next);
    toast.info("Đã lưu ngôn ngữ ưa thích.");
  };

  const changeToast = (enabled: boolean) => {
    setToastEnabled(enabled);
    localStorage.setItem("toast_enabled", String(enabled));
  };

  return (
    <div className="mx-auto flex h-full w-full max-w-2xl flex-col gap-6 overflow-y-auto p-6">
      <div>
        <h1 className="text-xl font-semibold text-gray-800">Cài đặt</h1>
        <p className="mt-1 text-sm text-gray-500">
          Tùy chọn được lưu trên thiết bị này.
        </p>
      </div>

      <section className="rounded-xl border border-gray-200 bg-white p-4">
        <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-gray-700">
          <Sun size={16} /> Giao diện
        </h2>
        <div className="flex gap-2">
          {(["light", "dark"] as Theme[]).map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => changeTheme(option)}
              className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-sm ${
                theme === option
                  ? "border-indigo-500 bg-indigo-50 text-indigo-700"
                  : "border-gray-200 text-gray-600 hover:bg-gray-50"
              }`}
            >
              {option === "light" ? <Sun size={16} /> : <Moon size={16} />}
              {option === "light" ? "Sáng" : "Tối"}
            </button>
          ))}
        </div>
      </section>

      <section className="rounded-xl border border-gray-200 bg-white p-4">
        <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-gray-700">
          <Globe size={16} /> Ngôn ngữ
        </h2>
        <select
          value={language}
          onChange={(event) => changeLanguage(event.target.value)}
          className="rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-indigo-400"
        >
          <option value="vi">Tiếng Việt</option>
          <option value="en">English</option>
        </select>
        <p className="mt-2 text-xs text-gray-400">
          Hiện giao diện chỉ hiển thị tiếng Việt; tùy chọn được lưu để dùng khi có bản dịch.
        </p>
      </section>

      <section className="rounded-xl border border-gray-200 bg-white p-4">
        <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-gray-700">
          <Bell size={16} /> Thông báo
        </h2>
        <label className="flex cursor-pointer items-center justify-between text-sm text-gray-700">
          Hiện toast thông báo trong ứng dụng
          <input
            type="checkbox"
            checked={toastEnabled}
            onChange={(event) => changeToast(event.target.checked)}
            className="h-4 w-4 accent-indigo-600"
          />
        </label>
      </section>
    </div>
  );
}
