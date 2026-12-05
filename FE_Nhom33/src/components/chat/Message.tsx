import { Copy, Forward, Pin, Reply, User } from "lucide-react";
import { AttachmentBubble } from "./AttachmentBubble";
import { toast } from "@/utils/toast";
import type { MessageContent, MessagePayloadType } from "@/types/Message";
import { MARKDOWN_PROSE_CLASS, markdownToHtml } from "@/utils/markdownUtil";

const renderMarkdown = (text: string) => (
    <div
        style={{ fontSize: "var(--chat-font-size, 15px)" }}
        className={MARKDOWN_PROSE_CLASS}
        dangerouslySetInnerHTML={{ __html: markdownToHtml(text) }}
    />
);

interface MessageProps {
    rawMessage: string;
    isOwner: boolean;
    username: string;
    time: string;
    onReply?: () => void;
    onForward?: () => void;
    onPin?: () => void;
    isPinned?: boolean;
}

const extractMessageContent = (rawMessage: string): MessageContent => {
    if (!rawMessage) {
        return { type: "chat", content: "", attachment: [] };
    }

    try {
        const parsed = JSON.parse(rawMessage) as Partial<MessageContent> | null;
        if (parsed && typeof parsed === "object") {
            const type: MessagePayloadType =
                parsed.type === "sticker" || parsed.type === "attachment" ? parsed.type : "chat";
            const attachment = Array.isArray(parsed.attachment) ? parsed.attachment : [];

            if (parsed.type || parsed.content || attachment.length > 0) {
                return {
                    type,
                    content: typeof parsed.content === "string" ? parsed.content : "",
                    attachment,
                };
            }
        }
    } catch {
    }

    return { type: "chat", content: String(rawMessage), attachment: [] };
};

const formatTime = (time: string) => {
    if (!time) return "";

    const date = new Date(time);
    const options: Intl.DateTimeFormatOptions = {
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
    };

    if (date.toDateString() !== new Date().toDateString()) {
        options.day = "2-digit";
        options.month = "2-digit";
        options.year = "numeric";
    }

    return date.toLocaleTimeString("vi-VN", options);
};

const ActionButton = ({
    label,
    onClick,
    children,
}: {
    label: string;
    onClick: () => void;
    children: React.ReactNode;
}) => (
    <button
        type="button"
        title={label}
        aria-label={label}
        onClick={onClick}
        className="rounded p-1 text-gray-500 hover:bg-gray-200 hover:text-gray-800 transition-colors"
    >
        {children}
    </button>
);

export function Message({
    rawMessage,
    isOwner,
    username,
    time,
    onReply,
    onForward,
    onPin,
    isPinned,
}: MessageProps) {
    const contentObj = extractMessageContent(rawMessage);
    if (!contentObj.content && contentObj.attachment.length === 0) return null;

    const formattedTime = formatTime(time);

    const handleCopy = async () => {
        const value = contentObj.content || rawMessage;
        try {
            await navigator.clipboard.writeText(value);
            toast.success("Đã sao chép tin nhắn");
        } catch {
            toast.error("Không thể sao chép tin nhắn");
        }
    };

    return (
        <div className="w-full group">
            <div className={`flex gap-1 ${isOwner ? "justify-end" : "justify-start"}`}>
                {!isOwner && (
                    <div className="w-10 h-10 my-1 rounded-full border p-2 border-black bg-gray-150 flex justify-center items-center bg-white shrink-0">
                        <User size={20} />
                    </div>
                )}
                <div className="max-w-[60%] lg:max-w-[50%]">
                    <div className="overflow-x-auto">
                        {contentObj.type === "sticker" && (
                            <div className="p-2">
                                {!isOwner && (
                                    <p className="text-gray-500 text-xs font-semibold mb-1">
                                        <span className="bg-gray-300 p-1 px-2 rounded-lg">
                                            {username}
                                        </span>
                                    </p>
                                )}
                                <img
                                    src={contentObj.content}
                                    alt="Sticker"
                                    className="w-32 h-32 object-contain"
                                />
                                {formattedTime && (
                                    <div className="w-full flex justify-end">
                                        <p className={`${isOwner ? "text-indigo-200" : "text-gray-500"} text-end rounded text-[10px] mt-2`}>
                                            <span className="w-fit p-1 rounded-lg bg-neutral-300">
                                                {formattedTime}
                                            </span>
                                        </p>
                                    </div>
                                )}
                            </div>
                        )}

                        {contentObj.attachment.length > 0 && (
                            <div className={`flex flex-col ${isOwner ? "items-end" : "items-start"} gap-1 my-1`}>
                                {contentObj.attachment.map((attachment, index) => (
                                    <AttachmentBubble
                                        key={`${typeof attachment === "string" ? attachment : attachment.url}-${index}`}
                                        value={attachment}
                                    />
                                ))}
                                {contentObj.type === "attachment" && (contentObj.content || formattedTime) && (
                                    <div className={`w-fit mt-1 p-2 px-3 rounded-2xl shadow-sm ${isOwner ? "bg-indigo-600 text-white" : "bg-white"}`}>
                                        {contentObj.content && renderMarkdown(contentObj.content)}
                                        {formattedTime && (
                                            <div className="w-full flex justify-end">
                                                <p className={`${isOwner ? "text-indigo-200" : "text-gray-500"} text-end rounded text-[10px] mt-2`}>
                                                    <span className="w-fit p-1 rounded-lg">
                                                        {formattedTime}
                                                    </span>
                                                </p>
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        )}

                        {(contentObj.type === "chat" || !contentObj.type) && (
                            <div className={`mt-1 p-2 px-3 break-words rounded-2xl shadow-sm ${isOwner ? "bg-indigo-600 text-white" : "bg-white"}`}>
                                {!isOwner && (
                                    <p className="text-gray-500 text-xs font-semibold mb-1">
                                        {username}
                                    </p>
                                )}
                                {renderMarkdown(contentObj.content)}
                                {formattedTime && (
                                    <div className="w-full flex justify-end">
                                        <p className={`${isOwner ? "text-indigo-200" : "text-gray-500"} text-end rounded text-[10px] mt-2`}>
                                            <span className="w-fit p-1 rounded-lg">
                                                {formattedTime}
                                            </span>
                                        </p>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>

                    <div
                        className={`mt-0.5 flex items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100 ${isOwner ? "justify-end" : "justify-start"}`}
                    >
                        {onReply && (
                            <ActionButton label="Trả lời" onClick={onReply}>
                                <Reply size={14} />
                            </ActionButton>
                        )}
                        {onForward && (
                            <ActionButton label="Chuyển tiếp" onClick={onForward}>
                                <Forward size={14} />
                            </ActionButton>
                        )}
                        {onPin && (
                            <ActionButton label={isPinned ? "Bỏ ghim" : "Ghim tin nhắn"} onClick={onPin}>
                                <Pin size={14} className={isPinned ? "text-indigo-600" : ""} fill={isPinned ? "currentColor" : "none"} />
                            </ActionButton>
                        )}
                        <ActionButton label="Sao chép" onClick={() => void handleCopy()}>
                            <Copy size={14} />
                        </ActionButton>
                    </div>
                </div>
            </div>
        </div>
    );
}
