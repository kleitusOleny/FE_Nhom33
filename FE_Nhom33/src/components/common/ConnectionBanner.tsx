import { useEffect, useState } from "react";
import { WebsocketInstance, type ConnectionState } from "@/socket/WebsocketInstance";

function getConnectionState(): ConnectionState {
  const socket = WebsocketInstance.getInstance().getSocketForBanner();
  const isSocketOpen = socket?.readyState === WebSocket.OPEN;
  const isBrowserOnline = navigator.onLine;

  if (isSocketOpen) return "online";
  if (!isBrowserOnline) return "offline";
  return "connecting";
}

export function ConnectionBanner() {
  const [connectionState, setConnectionState] = useState<ConnectionState>(getConnectionState());
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  useEffect(() => {
    const ws = WebsocketInstance.getInstance();
    const unsubConnState = ws.subscribeConnectionState(setConnectionState);

    let lastState = connectionState;
    const interval = setInterval(() => {
      const newState = getConnectionState();
      if (newState !== lastState) {
        lastState = newState;
        setConnectionState(newState);
      }
      const socket = ws.getSocketForBanner();
      if (socket?.readyState !== WebSocket.OPEN) {
        if (newState === "connecting") {
          setElapsedSeconds(prev => prev + 1);
        } else {
          setElapsedSeconds(0);
        }
      }
    }, 1000);

    return () => {
      unsubConnState();
      clearInterval(interval);
    };
  }, [connectionState]);

  // No banner when online
  if (connectionState === "online") return null;

  // Offline state: browser offline
  if (connectionState === "offline") {
    return (
      <div
        role="status"
        aria-live="polite"
        className="fixed top-0 left-0 right-0 z-[1000] bg-red-50 border-b border-red-200 px-4 py-2 text-sm text-red-800 dark:bg-red-900/20 dark:text-red-200 dark:border-red-800"
      >
        Mất kết nối mạng
      </div>
    );
  }

  // Connecting/reconnecting state
  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed top-0 left-0 right-0 z-[1000] bg-amber-50 border-b border-amber-200 px-4 py-2 text-sm text-amber-800 dark:bg-amber-900/20 dark:text-amber-200 dark:border-amber-800"
    >
      <div className="flex items-center gap-2">
        <span className="font-medium">Đang kết nối lại...</span>
        {elapsedSeconds > 0 && (
          <span className="text-amber-600 dark:text-amber-400">
            {elapsedSeconds}s
          </span>
        )}
      </div>
    </div>
  );
}