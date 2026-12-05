import { useEffect, useRef, useState } from "react";
import { useDispatch } from "react-redux";
import { useNavigate, useParams } from "react-router-dom";
import { CheckCircle2, Home, Loader2, MessagesSquare, TriangleAlert } from "lucide-react";
import { WebsocketInstance } from "@/socket/WebsocketInstance";
import { WebSocketEvent } from "@/socket/types/WebSoketMessage";
import { chatSocketService } from "@/services/chatSocketService";
import { openOrAddChatTarget } from "@/store/slice/chatSlice";
import type { AppDispatch } from "@/store/store";

type JoinStatus = "joining" | "success" | "error";

/**
 * Trang đích của link mời tham gia nhóm (/g/<tên nhóm>).
 * Tự động gửi yêu cầu tham gia khi mở link, sau đó chuyển vào phòng chat.
 */
export function JoinRoomByLink() {
  const { roomName = "" } = useParams();
  const decodedRoom = decodeURIComponent(roomName).trim();
  const dispatch = useDispatch<AppDispatch>();
  const navigate = useNavigate();

  const [status, setStatus] = useState<JoinStatus>(decodedRoom ? "joining" : "error");
  const [errorMessage, setErrorMessage] = useState(
    decodedRoom ? "" : "Link mời không hợp lệ: thiếu tên nhóm."
  );
  const settledRef = useRef(false);

  useEffect(() => {
    const username = (localStorage.getItem("username") || "").trim();
    const reLoginCode = localStorage.getItem("re_login_code");
    if (!username || !reLoginCode) {
      navigate("/login", { replace: true });
      return;
    }

    if (!decodedRoom) return;

    const ws = WebsocketInstance.getInstance();
    settledRef.current = false;

    let sendTimer: number | undefined;
    let redirectTimer: number | undefined;

    const unsubscribe = ws.subscribe(WebSocketEvent.JOIN_ROOM, (response) => {
      if (settledRef.current) return;
      settledRef.current = true;

      if (response.status === "success") {
        const data = response.data as unknown as {
          name?: string;
          user?: { id: number }[];
        };
        const name = data?.name || decodedRoom;
        dispatch(
          openOrAddChatTarget({
            name,
            type: 1,
            actionTime: new Date().toISOString(),
            memberCount: data?.user?.length ?? 1,
          })
        );
        setStatus("success");
        redirectTimer = window.setTimeout(() => {
          navigate("/chat", { replace: true });
        }, 1200);
      } else {
        setStatus("error");
        setErrorMessage(
          response.mes === "Room not found"
            ? `Không tìm thấy nhóm "${decodedRoom}".`
            : response.mes || "Không thể tham gia nhóm này."
        );
      }
    });

    let attempts = 0;
    const sendJoinRequest = () => {
      if (settledRef.current) return;
      const socket = ws.getSocket;
      if (socket && socket.readyState === WebSocket.OPEN) {
        chatSocketService.joinRoom(decodedRoom);
        return;
      }
      attempts += 1;
      if (attempts > 80) {
        setStatus("error");
        setErrorMessage("Máy chủ chat chưa sẵn sàng. Vui lòng thử lại sau.");
        return;
      }
      sendTimer = window.setTimeout(sendJoinRequest, 150);
    };

    sendJoinRequest();

    return () => {
      unsubscribe();
      if (sendTimer) window.clearTimeout(sendTimer);
      if (redirectTimer) window.clearTimeout(redirectTimer);
    };
  }, [decodedRoom, dispatch, navigate]);

  return (
    <div className="fixed inset-0 z-[1400] flex items-center justify-center bg-white p-4 dark:bg-gray-900">
      <div className="w-full max-w-sm rounded-2xl border border-gray-200 bg-white p-6 text-center shadow-lg dark:border-gray-700 dark:bg-gray-800">
        {status === "joining" && (
          <>
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300">
              <MessagesSquare size={28} />
            </div>
            <p className="text-lg font-semibold text-gray-800 dark:text-gray-100">
              Đang tham gia nhóm
            </p>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              {decodedRoom || "..."}
            </p>
            <p className="mt-4 flex items-center justify-center gap-2 text-sm text-gray-500 dark:text-gray-400">
              <Loader2 size={16} className="animate-spin" />
              Vui lòng chờ trong giây lát...
            </p>
          </>
        )}

        {status === "success" && (
          <>
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300">
              <CheckCircle2 size={28} />
            </div>
            <p className="text-lg font-semibold text-gray-800 dark:text-gray-100">
              Tham gia nhóm thành công!
            </p>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              Đang mở phòng chat...
            </p>
          </>
        )}

        {status === "error" && (
          <>
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-red-50 text-red-600 dark:bg-red-500/15 dark:text-red-300">
              <TriangleAlert size={28} />
            </div>
            <p className="text-lg font-semibold text-gray-800 dark:text-gray-100">
              Không thể tham gia nhóm
            </p>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              {errorMessage}
            </p>
            <div className="mt-5 flex flex-col gap-2">
              <button
                type="button"
                onClick={() => navigate("/chat", { replace: true })}
                className="flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-indigo-500"
              >
                <MessagesSquare size={16} />
                Vào trang chat
              </button>
              <button
                type="button"
                onClick={() => navigate("/", { replace: true })}
                className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-700"
              >
                <Home size={16} />
                Về trang chủ
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
