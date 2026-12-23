import { useState } from "react";
import { useOutletContext } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { X } from "lucide-react";
import { ChatInterface } from "./ChatInterface";
import type { LayoutOutletContext } from "@/route/Layout";
import { chatSocketService } from "@/services/chatSocketService";
import { toast } from "@/utils/toast";
import { addIncomingMessage } from "@/store/slice/chatSlice";
import type { AppDispatch, RootState } from "@/store/store";

interface ChatTarget {
    name: string;
    type: 0 | 1;
    actionTime?: string;
    memberCount?: number;
}

interface ChatMessage {
    id: number;
    name: string;
    to?: string;
    type?: number;
    mes: string;
    createAt: string;
}

const createEchoMessage = (
    to: string,
    sender: string,
    type: 0 | 1,
    payload: string
): ChatMessage => ({
    id: Date.now(),
    name: sender,
    to,
    type,
    mes: payload,
    createAt: new Date().toISOString(),
});

export function ChatBoxComponent() {
    const dispatch = useDispatch<AppDispatch>();
    const outletContext = useOutletContext<LayoutOutletContext | undefined>();
    const { currentTarget, peopleHistory, roomHistory, userList } = useSelector(
        (state: RootState) => state.chat
    );
    const [forwardPayload, setForwardPayload] = useState<string | null>(null);
    const authUsername = useSelector((state: RootState) => state.auth.username);
    const currentUsername =
        authUsername || localStorage.getItem("username") || "";

    const handleSend = (rawMessage: string) => {
        if (!currentTarget) return;

        const targetType = currentTarget.type;
        chatSocketService.sendMessage(currentTarget, rawMessage);

        dispatch(
            addIncomingMessage({
                targetName: currentTarget.name,
                type: targetType,
                message: {
                    id: -Date.now(),
                    name: currentUsername,
                    to: currentTarget.name,
                    type: targetType,
                    mes: rawMessage,
                    createAt: new Date().toISOString(),
                },
            })
        );
    };

    const handleForwardTo = (target: ChatTarget) => {
        if (!forwardPayload) return;
        chatSocketService.sendMessage(target, forwardPayload);
        dispatch(
            addIncomingMessage({
                targetName: target.name,
                type: target.type,
                message: createEchoMessage(target.name, currentUsername, target.type, forwardPayload),
            })
        );
        toast.success(`Đã chuyển tiếp tới ${target.name}`);
        setForwardPayload(null);
    };

    const currentMessages = currentTarget
        ? currentTarget.type === 1
            ? roomHistory[currentTarget.name]?.messages ?? []
            : peopleHistory[currentTarget.name] ?? []
        : [];

    return (
        <>
            <ChatInterface
                key={currentTarget ? `${currentTarget.type}-${currentTarget.name}` : "empty"}
                currentTarget={currentTarget}
                messages={currentMessages}
                currentUsername={currentUsername}
                onSend={handleSend}
                onForward={setForwardPayload}
                closeTabState={outletContext?.showRightSidebar ?? true}
                onCloseTab={() => outletContext?.toggleRightSidebar()}
                onOpenMenu={() => {}}
            />

            {forwardPayload && (
                <div
                    className="fixed inset-0 z-[900] flex items-center justify-center bg-black/40 p-4"
                    onClick={() => setForwardPayload(null)}
                >
                    <div
                        className="max-h-[70vh] w-full max-w-sm overflow-y-auto rounded-xl bg-white p-4 shadow-xl"
                        onClick={(event) => event.stopPropagation()}
                    >
                        <div className="mb-3 flex items-center justify-between">
                            <h3 className="font-semibold">Chuyển tiếp tới</h3>
                            <X size={18} className="cursor-pointer" onClick={() => setForwardPayload(null)} />
                        </div>
                        {userList.length === 0 && (
                            <p className="text-sm text-gray-500">Chưa có cuộc trò chuyện nào.</p>
                        )}
                        <div className="flex flex-col gap-1">
                            {userList
                                .filter((item) => item.name !== currentTarget?.name)
                                .map((item) => (
                                    <button
                                        key={`${item.type}-${item.name}`}
                                        type="button"
                                        onClick={() => handleForwardTo(item)}
                                        className="flex items-center gap-2 rounded-lg px-3 py-2 text-left text-sm hover:bg-indigo-50"
                                    >
                                        <span className="font-medium">{item.name}</span>
                                        <span className="text-xs text-gray-400">
                                            {item.type === 1 ? "Nhóm" : "Người dùng"}
                                        </span>
                                    </button>
                                ))}
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}
