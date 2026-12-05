import { useSelector } from "react-redux";
import { Loader2, RefreshCw, WifiOff } from "lucide-react";
import { WebsocketInstance } from "@/socket/WebsocketInstance";
import type { RootState } from "@/store/store";

/**
 * Lớp phủ toàn màn hình khi mất kết nối WebSocket.
 * Chỉ hiển thị khi đã từng kết nối và đang trong quá trình kết nối lại,
 * nhờ vậy không che giao diện ở lần tải trang đầu tiên.
 */
export function ConnectionStatusOverlay() {
  const isConnected = useSelector((state: RootState) => state.socket.isConnected);
  const isReconnecting = useSelector((state: RootState) => state.socket.isReconnecting);

  if (isConnected || !isReconnecting) return null;

  const handleRetry = () => {
    WebsocketInstance.getInstance().connect();
  };

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-0 z-[1500] flex flex-col items-center justify-center gap-4 bg-white/95 backdrop-blur-sm dark:bg-gray-900/95"
    >
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300">
        <WifiOff size={28} />
      </div>

      <div className="text-center">
        <p className="text-lg font-semibold text-gray-800 dark:text-gray-100">
          Mất kết nối máy chủ chat
        </p>
        <p className="mt-1 flex items-center justify-center gap-2 text-sm text-gray-500 dark:text-gray-400">
          <Loader2 size={16} className="animate-spin" />
          Đang thử kết nối lại tự động...
        </p>
      </div>

      <button
        type="button"
        onClick={handleRetry}
        className="flex cursor-pointer items-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-700 shadow-sm transition hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700"
      >
        <RefreshCw size={16} />
        Kết nối lại ngay
      </button>
    </div>
  );
}
