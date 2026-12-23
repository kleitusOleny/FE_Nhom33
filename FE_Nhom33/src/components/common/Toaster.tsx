import { useEffect, useState } from "react";
import {
  CircleCheck,
  CircleX,
  Info,
  RefreshCw,
  TriangleAlert,
  X,
} from "lucide-react";
import { subscribeToast, type ToastItem } from "@/utils/toast";
import type { ToastType } from "@/types/Toaster";

const ICONS: Record<ToastType, typeof Info> = {
  success: CircleCheck,
  error: CircleX,
  warning: TriangleAlert,
  info: Info,
  reconnect: RefreshCw,
};

const STYLES: Record<ToastType, string> = {
  success: "border-emerald-200 bg-emerald-50 text-emerald-800",
  error: "border-red-200 bg-red-50 text-red-800",
  warning: "border-amber-200 bg-amber-50 text-amber-800",
  info: "border-indigo-200 bg-indigo-50 text-indigo-800",
  reconnect: "border-sky-200 bg-sky-50 text-sky-800",
};

/** Số toast hiển thị tối đa; toast cũ hơn bị đẩy ra để không che danh sách tin nhắn. */
const MAX_VISIBLE = 3;

export function Toaster() {
  const [items, setItems] = useState<ToastItem[]>([]);

  useEffect(() => {
    const unsubscribe = subscribeToast((item: ToastItem) => {
      if (localStorage.getItem("toast_enabled") === "false") return;
      setItems((prev) => {
        const last = prev[prev.length - 1];
        if (last && last.message === item.message && last.type === item.type) {
          return prev;
        }
        return [...prev, item].slice(-MAX_VISIBLE);
      });
      window.setTimeout(() => {
        setItems((prev) => prev.filter((current) => current.id !== item.id));
      }, 3500);
    });
    return unsubscribe;
  }, []);

  if (items.length === 0) return null;

  return (
    <div className="fixed top-4 right-4 z-[1700] flex w-80 max-w-[calc(100vw-2rem)] flex-col gap-2">
      {items.map((item) => {
        const Icon = ICONS[item.type];
        return (
          <div
            key={item.id}
            role="status"
            className={`flex items-start gap-2 rounded-xl border px-3 py-2 shadow-lg text-sm ${STYLES[item.type]}`}
          >
            <Icon size={18} className="mt-0.5 shrink-0" />
            <span className="flex-1 break-words">{item.message}</span>
            <button
              type="button"
              aria-label="Đóng thông báo"
              className="shrink-0 rounded p-0.5 opacity-60 hover:opacity-100"
              onClick={() =>
                setItems((prev) => prev.filter((current) => current.id !== item.id))
              }
            >
              <X size={14} />
            </button>
          </div>
        );
      })}
    </div>
  );
}
