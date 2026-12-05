import { useState } from "react";
import { Link } from "react-router-dom";
import { Globe, Moon, Sun, Bell, Info, ShieldCheck, PaintbrushVertical } from "lucide-react";
import { toast } from "@/utils/toast";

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

      <section className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-800/60">
        <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-gray-700 dark:text-gray-200">
          <PaintbrushVertical size={16} /> Chủ đề hiển thị
        </h2>
        <p className="mb-3 text-xs text-gray-500 dark:text-gray-400">
          Mọi thay đổi được áp dụng ngay và tự động lưu trên thiết bị này.
        </p>
        <div className="grid gap-3 sm:grid-cols-2">
          {(["light", "dark"] as Theme[]).map((option) => {
            const isActive = theme === option;
            return (
              <button
                key={option}
                type="button"
                onClick={() => changeTheme(option)}
                aria-pressed={isActive}
                className={`overflow-hidden rounded-xl border-2 text-left transition ${
                  isActive
                    ? "border-indigo-500 shadow-md shadow-indigo-500/20"
                    : "border-gray-200 hover:border-indigo-200 dark:border-gray-700"
                }`}
              >
                <div
                  className={`flex items-center justify-between px-3 py-2 text-sm font-medium ${
                    option === "light"
                      ? "bg-indigo-400 text-white"
                      : "bg-neutral-700 text-white"
                  }`}
                >
                  <span className="flex items-center gap-2">
                    {option === "light" ? <Sun size={15} /> : <Moon size={15} />}
                    {option === "light" ? "Chế độ sáng" : "Chế độ tối"}
                  </span>
                  {isActive && (
                    <span className="rounded-full bg-white/20 px-2 py-0.5 text-[10px] uppercase tracking-wide">
                      Đang dùng
                    </span>
                  )}
                </div>
                <div
                  className={`h-24 p-2 ${option === "light" ? "bg-gray-100" : "bg-neutral-900"}`}
                >
                  <div className="flex h-full gap-1.5">
                    <div
                      className={`w-1/3 rounded-md ${option === "light" ? "bg-white" : "bg-neutral-800"}`}
                    >
                      <div
                        className={`mx-1.5 mt-1.5 h-1.5 rounded-full ${option === "light" ? "bg-gray-300" : "bg-neutral-600"}`}
                      />
                      <div
                        className={`mx-1.5 mt-1 h-1.5 w-2/3 rounded-full ${option === "light" ? "bg-gray-200" : "bg-neutral-700"}`}
                      />
                    </div>
                    <div
                      className={`flex-1 rounded-md ${option === "light" ? "bg-white" : "bg-neutral-800"}`}
                    >
                      <div
                        className={`m-1.5 h-2 w-1/2 rounded-full ${option === "light" ? "bg-indigo-300" : "bg-indigo-500/70"}`}
                      />
                      <div
                        className={`mx-1.5 mt-1 h-2 w-3/4 rounded-full ${option === "light" ? "bg-gray-200" : "bg-neutral-700"}`}
                      />
                      <div
                        className={`mx-1.5 mt-1 h-2 w-2/3 rounded-full ${option === "light" ? "bg-gray-200" : "bg-neutral-700"}`}
                      />
                    </div>
                  </div>
                </div>
              </button>
            );
          })}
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

      <section className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-800/60">
        <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-gray-700 dark:text-gray-200">
          <Bell size={16} /> Thông báo
        </h2>
        <label className="flex cursor-pointer items-center justify-between text-sm text-gray-700 dark:text-gray-300">
          Hiện toast thông báo trong ứng dụng
          <input
            type="checkbox"
            checked={toastEnabled}
            onChange={(event) => changeToast(event.target.checked)}
            className="h-4 w-4 accent-indigo-600"
          />
        </label>
      </section>

      <section className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-800/60">
        <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-gray-700 dark:text-gray-200">
          <Info size={16} /> Thông tin ứng dụng
        </h2>
        <div className="flex flex-col gap-1 text-sm">
          <Link
            to="/about"
            className="flex items-center justify-between rounded-lg px-2 py-2 text-gray-700 transition hover:bg-gray-50 dark:text-gray-200 dark:hover:bg-gray-700/60"
          >
            <span className="flex items-center gap-2">
              <Info size={15} className="text-gray-400" />
              Giới thiệu & phiên bản
            </span>
            <span className="text-xs text-gray-400">1.0.0</span>
          </Link>
          <Link
            to="/privacy"
            className="flex items-center justify-between rounded-lg px-2 py-2 text-gray-700 transition hover:bg-gray-50 dark:text-gray-200 dark:hover:bg-gray-700/60"
          >
            <span className="flex items-center gap-2">
              <ShieldCheck size={15} className="text-gray-400" />
              Chính sách bảo mật
            </span>
            <span className="text-xs text-gray-400">Xem</span>
          </Link>
        </div>
      </section>
    </div>
  );
}
